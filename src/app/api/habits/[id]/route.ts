import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";
import { mapPrismaHabit } from "@/lib/coaching/mappers";
import { updateHabitSchema } from "@/lib/coaching/schemas";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;
  const { id } = await context.params;

  try {
    const row = await prisma.userHabit.findUnique({ where: { id } });
    if (!row) return NextResponse.json({ error: "Habit not found." }, { status: 404 });
    assertRecordOwner(row.userId, userId);
    return NextResponse.json({ habit: mapPrismaHabit(row) });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load habit." }, { status: 500 });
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

  const parsed = updateHabitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid habit update.", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.userHabit.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Habit not found." }, { status: 404 });
    assertRecordOwner(existing.userId, userId);

    const d = parsed.data;
    const updated = await prisma.userHabit.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
        ...(d.category !== undefined ? { category: d.category } : {}),
        ...(d.frequency !== undefined ? { frequency: d.frequency } : {}),
        ...(d.schedule !== undefined
          ? {
              scheduleJson: d.schedule
                ? (d.schedule as unknown as Prisma.InputJsonValue)
                : undefined,
            }
          : {}),
        ...(d.targetValue !== undefined ? { targetValue: d.targetValue } : {}),
        ...(d.unit !== undefined ? { unit: d.unit } : {}),
        ...(d.preferredTime !== undefined ? { preferredTime: d.preferredTime } : {}),
        ...(d.startDateKey !== undefined ? { startDateKey: d.startDateKey } : {}),
        ...(d.status !== undefined ? { status: d.status } : {}),
      },
    });
    return NextResponse.json({ habit: mapPrismaHabit(updated) });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update habit." }, { status: 500 });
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
    const existing = await prisma.userHabit.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Habit not found." }, { status: 404 });
    assertRecordOwner(existing.userId, userId);

    await prisma.userHabit.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete habit." }, { status: 500 });
  }
}
