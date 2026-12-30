import "server-only";
import { prisma } from "@/lib/prisma/client";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";
import { isAllowedActionType } from "./assistant-safety";
import { validateActionPayload } from "./action-validator";

/**
 * Executes an approved AssistantActionProposal strictly inside user ownership
 * bounds with idempotency so double-approvals never create duplicate records.
 */
export async function executeApprovedAction(params: {
  actionId: string;
  userId: string;
}): Promise<{ ok: true; status: "executed" } | { ok: false; status: number; error: string }> {
  const proposal = await prisma.assistantActionProposal.findUnique({
    where: { id: params.actionId },
  });
  if (!proposal) {
    return { ok: false, status: 404, error: "Action proposal not found." };
  }
  assertRecordOwner(proposal.userId, params.userId);

  // Idempotency guard: already executed returns success without re-writing
  if (proposal.status === "executed") {
    return { ok: true, status: "executed" };
  }
  if (proposal.status === "cancelled") {
    return { ok: false, status: 409, error: "Cancelled actions cannot be executed." };
  }
  if (!isAllowedActionType(proposal.actionType)) {
    return { ok: false, status: 400, error: "Action type is not permitted." };
  }

  const validated = validateActionPayload(proposal.actionType, proposal.payloadJson);
  if (!validated.ok) {
    await prisma.assistantActionProposal.update({
      where: { id: proposal.id },
      data: { status: "failed", executionError: validated.error },
    });
    return { ok: false, status: 400, error: validated.error };
  }

  const d = validated.data;

  try {
    if (proposal.actionType === "log_water") {
      await prisma.hydrationLog.upsert({
        where: {
          userId_externalKey: {
            userId: params.userId,
            externalKey: proposal.actionKey,
          },
        },
        create: {
          userId: params.userId,
          externalKey: proposal.actionKey,
          localDateKey: String(d.dateKey),
          amountMl: Number(d.amountMl),
          label: String(d.label ?? "Assistant Glass"),
        },
        update: {},
      });
    } else if (proposal.actionType === "create_habit") {
      await prisma.userHabit.create({
        data: {
          userId: params.userId,
          title: String(d.title),
          description: d.description ? String(d.description) : "",
          category: String(d.category),
          frequency: String(d.frequency ?? "daily"),
          startDateKey: String(d.startDateKey),
          status: "active",
        },
      });
    } else if (proposal.actionType === "complete_habit_checkin") {
      const habit = await prisma.userHabit.findUnique({
        where: { id: String(d.habitId) },
      });
      if (!habit) {
        throw new Error("Referenced habit no longer exists.");
      }
      assertRecordOwner(habit.userId, params.userId);
      await prisma.habitCheckIn.upsert({
        where: {
          habitId_dateKey: {
            habitId: habit.id,
            dateKey: String(d.dateKey),
          },
        },
        create: {
          habitId: habit.id,
          userId: params.userId,
          dateKey: String(d.dateKey),
          status: String(d.status ?? "completed"),
          completedAt: d.status === "skipped" ? null : new Date(),
        },
        update: {
          status: String(d.status ?? "completed"),
          completedAt: d.status === "skipped" ? null : new Date(),
        },
      });
    } else if (proposal.actionType === "dismiss_recommendation") {
      await prisma.recommendationFeedback.upsert({
        where: {
          userId_recommendationKey: {
            userId: params.userId,
            recommendationKey: String(d.recommendationKey),
          },
        },
        create: {
          userId: params.userId,
          recommendationKey: String(d.recommendationKey),
          feedbackType: "not_interested",
        },
        update: {
          feedbackType: "not_interested",
        },
      });
    }

    await prisma.assistantActionProposal.update({
      where: { id: proposal.id },
      data: {
        status: "executed",
        executionError: null,
        executedAt: new Date(),
      },
    });
    return { ok: true, status: "executed" };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Action execution failed.";
    await prisma.assistantActionProposal.update({
      where: { id: proposal.id },
      data: { status: "failed", executionError: message },
    });
    return { ok: false, status: 500, error: message };
  }
}
