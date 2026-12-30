import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma/client";
import { getLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { loadUnifiedPersonalization } from "@/lib/personalization/context-aggregator";
import { detectProactiveTriggers } from "./proactive-trigger-engine";
import { buildNotificationsFromTriggers } from "./notification-engine";
import type { AssistantBriefing } from "./types";

/**
 * Orchestrates proactive triggers, deduplicated action proposals, and in-app
 * notifications strictly scoped to `userId`. Zero LLM calls required.
 */
export async function syncAssistantForUser(
  userId: string,
  dateKey = getLocalDateKey()
): Promise<AssistantBriefing> {
  const { context, dailyPlan } = await loadUnifiedPersonalization(userId, dateKey);
  const triggers = detectProactiveTriggers(context);
  const notificationDrafts = buildNotificationsFromTriggers(dateKey, triggers);

  const proposalDrafts = triggers
    .filter((t) => Boolean(t.proposedAction))
    .map((t) => t.proposedAction!);

  await prisma.$transaction([
    ...proposalDrafts.map((p) =>
      prisma.assistantActionProposal.upsert({
        where: { userId_actionKey: { userId, actionKey: p.actionKey } },
        create: {
          userId,
          actionKey: p.actionKey,
          actionType: p.actionType,
          title: p.title,
          reason: p.reason,
          expectedChange: p.expectedChange,
          payloadJson: p.payload as Prisma.InputJsonValue,
          status: "pending",
        },
        update: {},
      })
    ),
    ...notificationDrafts.map((n) =>
      prisma.appNotification.upsert({
        where: { userId_notificationKey: { userId, notificationKey: n.notificationKey } },
        create: {
          userId,
          notificationKey: n.notificationKey,
          type: n.type,
          title: n.title,
          body: n.body,
          priority: n.priority,
          destination: n.destination,
          expiresAt: new Date(n.expiresAtIso),
        },
        update: {},
      })
    ),
  ]);

  const [pendingActionsCount, unreadNotificationsCount] = await Promise.all([
    prisma.assistantActionProposal.count({ where: { userId, status: "pending" } }),
    prisma.appNotification.count({
      where: { userId, isDismissed: false, isRead: false },
    }),
  ]);

  const headline =
    triggers.length > 0
      ? triggers[0].title
      : "Everything looks calm and on track today";

  const summary =
    triggers.length > 0
      ? `${triggers.length} proactive signal${triggers.length === 1 ? "" : "s"} identified from your logged FitOS records (${pendingActionsCount} action${pendingActionsCount === 1 ? "" : "s"} awaiting your approval).`
      : "No urgent gaps detected. Continue following your Daily Plan steadily.";

  return {
    dateKey,
    headline,
    summary,
    priorities: dailyPlan.priorities.map((p) => p.title),
    triggers,
    pendingActionsCount,
    unreadNotificationsCount,
    generatedAt: new Date().toISOString(),
  };
}
