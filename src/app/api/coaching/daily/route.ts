import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { getLocalDateKey, shiftLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { computeUserDailySummary } from "@/lib/intelligence/health-intelligence-engine";
import { calculateHabitMetrics } from "@/lib/coaching/habit-calculator";
import { generateHabitRecommendations } from "@/lib/coaching/recommendation-engine";
import { buildDailyActionPlan } from "@/lib/coaching/daily-action-plan";
import { mapPrismaCheckIn, mapPrismaHabit } from "@/lib/coaching/mappers";
import { dateKeySchema } from "@/lib/coaching/schemas";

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
    const [summary, habitRows, checkInRows, profile] = await Promise.all([
      computeUserDailySummary(userId, dateKey),
      prisma.userHabit.findMany({ where: { userId } }),
      prisma.habitCheckIn.findMany({
        where: { userId, dateKey: { gte: sinceKey, lte: dateKey } },
      }),
      prisma.userHealthProfile.findUnique({ where: { userId } }),
    ]);

    const habits = habitRows.map(mapPrismaHabit);
    const checkIns = checkInRows.map(mapPrismaCheckIn);
    const habitMetrics = habits.map((habit) =>
      calculateHabitMetrics({ habit, checkIns, dateKey })
    );

    const actionPlan = buildDailyActionPlan({
      habits,
      habitMetrics,
      summary,
      maxItems: 5,
    });

    const recommendations = generateHabitRecommendations({
      summary,
      existingHabits: habits,
      foodPreference: profile?.foodPreference,
    });

    return NextResponse.json({
      dateKey,
      actionPlan,
      recommendations,
      habitMetrics,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load daily coaching plan." },
      { status: 500 }
    );
  }
}
