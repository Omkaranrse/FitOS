import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { isAllowedActionType } from "@/lib/assistant/assistant-safety";
import { validateActionPayload } from "@/lib/assistant/action-validator";

const createActionSchema = z.object({
  actionKey: z.string().trim().min(3).max(120),
  actionType: z.string().trim(),
  title: z.string().trim().min(2).max(120),
  reason: z.string().trim().min(2).max(400),
  expectedChange: z.string().trim().max(240).optional(),
  payload: z.record(z.string(), z.unknown()),
});

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");

  try {
    const rows = await prisma.assistantActionProposal.findMany({
      where: {
        userId,
        ...(status && ["pending", "executed", "cancelled", "failed"].includes(status)
          ? { status }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return NextResponse.json({
      actions: rows.map((r) => ({
        id: r.id,
        actionKey: r.actionKey,
        actionType: r.actionType,
        title: r.title,
        reason: r.reason,
        expectedChange: r.expectedChange,
        payload: r.payloadJson,
        status: r.status,
        executionError: r.executionError,
        executedAt: r.executedAt ? r.executedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch {
    return NextResponse.json({ error: "Failed to load actions." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createActionSchema.safeParse(body);
  if (!parsed.success || !isAllowedActionType(parsed.data.actionType)) {
    return NextResponse.json({ error: "Unsupported or invalid action proposal." }, { status: 400 });
  }

  const validated = validateActionPayload(parsed.data.actionType, parsed.data.payload);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  try {
    const row = await prisma.assistantActionProposal.upsert({
      where: { userId_actionKey: { userId, actionKey: parsed.data.actionKey } },
      create: {
        userId,
        actionKey: parsed.data.actionKey,
        actionType: parsed.data.actionType,
        title: parsed.data.title,
        reason: parsed.data.reason,
        expectedChange: parsed.data.expectedChange ?? "",
        payloadJson: validated.data as Prisma.InputJsonValue,
        status: "pending",
      },
      update: {},
    });
    return NextResponse.json({ action: row }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to propose action." }, { status: 500 });
  }
}
