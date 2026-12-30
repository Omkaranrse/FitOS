import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { getLocalDateKey, shiftLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { calculateHabitMetrics } from "@/lib/coaching/habit-calculator";
import { mapPrismaCheckIn, mapPrismaHabit } from "@/lib/coaching/mappers";
import { createHabitSchema, dateKeySchema } from "@/lib/coaching/schemas";

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  const { searchParams } = new URL(request.url);
  const rawDate = searchParams.get("dateKey");
  const parsedDate = rawDate ? dateKeySchema.safeParse(rawDate) : null;
  if (parsedDate && !parsedDate.success) {
    return NextResponse.json({ error: "Invalid dateKey." }, { status: 400 });
  }
  const dateKey = parsedDate?.data ?? getLocalDateKey();
  const sinceKey = shiftLocalDateKey(dateKey, -90);

  try {
    const [habitRows, checkInRows] = await Promise.all([
      prisma.userHabit.findMany({
        where: { userId },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      }),
      prisma.habitCheckIn.findMany({
        where: { userId, dateKey: { gte: sinceKey, lte: dateKey } },
        orderBy: { dateKey: "desc" },
      }),
    ]);

    const habits = habitRows.map(mapPrismaHabit);
    const checkIns = checkInRows.map(mapPrismaCheckIn);
    const metrics = habits.map((habit) =>
      calculateHabitMetrics({ habit, checkIns, dateKey })
    );

    return NextResponse.json({ habits, metrics, checkIns, dateKey });
  } catch {
    return NextResponse.json({ error: "Failed to load habits." }, { status: 500 });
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

  const parsed = createHabitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid habit fields.", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const d = parsed.data;
    const row = await prisma.userHabit.create({
      data: {
        userId,
        title: d.title,
        description: d.description ?? "",
        category: d.category,
        frequency: d.frequency,
        scheduleJson: d.schedule
          ? (d.schedule as unknown as Prisma.InputJsonValue)
          : undefined,
        targetValue: d.targetValue ?? null,
        unit: d.unit ?? null,
        preferredTime: d.preferredTime ?? null,
        startDateKey: d.startDateKey ?? getLocalDateKey(),
        status: "active",
      },
    });
    return NextResponse.json({ habit: mapPrismaHabit(row) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create habit." }, { status: 500 });
  }
}
