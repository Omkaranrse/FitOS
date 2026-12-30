import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";
import { getLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { mapPrismaCheckIn, sanitizeNote } from "@/lib/coaching/mappers";
import { upsertCheckInSchema } from "@/lib/coaching/schemas";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;
  const { id: habitId } = await context.params;

  try {
    const habit = await prisma.userHabit.findUnique({ where: { id: habitId } });
    if (!habit) return NextResponse.json({ error: "Habit not found." }, { status: 404 });
    assertRecordOwner(habit.userId, userId);

    const rows = await prisma.habitCheckIn.findMany({
      where: { habitId, userId },
      orderBy: { dateKey: "desc" },
      take: 90,
    });
    return NextResponse.json({ checkIns: rows.map(mapPrismaCheckIn) });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load check-ins." }, { status: 500 });
  }
}

async function handleUpsert(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;
  const { id: habitId } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = upsertCheckInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid check-in payload." }, { status: 400 });
  }

  try {
    const habit = await prisma.userHabit.findUnique({ where: { id: habitId } });
    if (!habit) return NextResponse.json({ error: "Habit not found." }, { status: 404 });
    assertRecordOwner(habit.userId, userId);

    const dateKey = parsed.data.dateKey ?? getLocalDateKey();
    const note = sanitizeNote(parsed.data.note);
    const completedAt = parsed.data.status === "completed" ? new Date() : null;

    // Atomic upsert on unique (habitId, dateKey) prevents duplicate check-ins
    const row = await prisma.habitCheckIn.upsert({
      where: { habitId_dateKey: { habitId, dateKey } },
      create: {
        habitId,
        userId,
        dateKey,
        status: parsed.data.status,
        actualValue: parsed.data.actualValue ?? null,
        note,
        completedAt,
      },
      update: {
        status: parsed.data.status,
        actualValue: parsed.data.actualValue ?? null,
        note,
        completedAt,
      },
    });
    return NextResponse.json({ checkIn: mapPrismaCheckIn(row) }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to save check-in." }, { status: 500 });
  }
}

export const POST = handleUpsert;
export const PATCH = handleUpsert;
