import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";
import { mapPrismaGoal } from "@/lib/coaching/mappers";
import { updateGoalSchema } from "@/lib/coaching/schemas";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;
  const { id } = await context.params;

  try {
    const row = await prisma.userGoal.findUnique({ where: { id } });
    if (!row) return NextResponse.json({ error: "Goal not found." }, { status: 404 });
    assertRecordOwner(row.userId, userId);
    return NextResponse.json({ goal: mapPrismaGoal(row) });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load goal." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateGoalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid goal update.", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.userGoal.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Goal not found." }, { status: 404 });
    assertRecordOwner(existing.userId, userId);

    const d = parsed.data;
    const updated = await prisma.userGoal.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
        ...(d.category !== undefined ? { category: d.category } : {}),
        ...(d.targetValue !== undefined ? { targetValue: d.targetValue } : {}),
        ...(d.unit !== undefined ? { unit: d.unit } : {}),
        ...(d.frequency !== undefined ? { frequency: d.frequency } : {}),
        ...(d.startDateKey !== undefined ? { startDateKey: d.startDateKey } : {}),
        ...(d.targetDateKey !== undefined ? { targetDateKey: d.targetDateKey } : {}),
        ...(d.currentValue !== undefined ? { currentValue: d.currentValue } : {}),
        ...(d.status !== undefined ? { status: d.status } : {}),
        ...(d.priority !== undefined ? { priority: d.priority } : {}),
        ...(d.linkedMetric !== undefined ? { linkedMetric: d.linkedMetric } : {}),
      },
    });
    return NextResponse.json({ goal: mapPrismaGoal(updated) });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update goal." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;
  const { id } = await context.params;

  try {
    const existing = await prisma.userGoal.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Goal not found." }, { status: 404 });
    assertRecordOwner(existing.userId, userId);

    await prisma.userGoal.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete goal." }, { status: 500 });
  }
}
