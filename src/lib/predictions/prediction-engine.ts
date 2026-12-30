import "server-only";
import { prisma } from "@/lib/prisma/client";
import { getLocalDateKey, shiftLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { calculateHabitMetrics } from "@/lib/coaching/habit-calculator";
import { mapPrismaCheckIn, mapPrismaGoal, mapPrismaHabit } from "@/lib/coaching/mappers";
import { computeWeightForecast } from "./weight-forecast";
import { computeNutritionForecast, type DailyNutritionEntry } from "./nutrition-forecast";
import { computeHydrationForecast, type DailyHydrationEntry } from "./hydration-forecast";
import { computeHabitForecast } from "./habit-forecast";
import { computeGoalProjections } from "./goal-projection";

export async function loadUserPredictionsBundle(
  userId: string,
  referenceDateKey = getLocalDateKey()
) {
  const start90d = shiftLocalDateKey(referenceDateKey, -90);
  const start14d = shiftLocalDateKey(referenceDateKey, -13);
  const start7d = shiftLocalDateKey(referenceDateKey, -6);

  const [profile, weightRows, mealRows, hydrationRows, workoutRows, goalRows, habitRows, checkInRows] =
    await Promise.all([
      prisma.userHealthProfile.findUnique({ where: { userId } }),
      prisma.weightLog.findMany({
        where: { userId, localDateKey: { gte: start90d, lte: referenceDateKey } },
        orderBy: { localDateKey: "asc" },
      }),
      prisma.mealLog.findMany({
        where: { userId, localDateKey: { gte: start14d, lte: referenceDateKey } },
        include: { items: true },
      }),
      prisma.hydrationLog.findMany({
        where: { userId, localDateKey: { gte: start14d, lte: referenceDateKey } },
      }),
      prisma.workoutLog.findMany({
        where: { userId, localDateKey: { gte: start7d, lte: referenceDateKey } },
      }),
      prisma.userGoal.findMany({ where: { userId } }),
      prisma.userHabit.findMany({ where: { userId, status: "active" } }),
      prisma.habitCheckIn.findMany({
        where: { userId, dateKey: { gte: start90d, lte: referenceDateKey } },
      }),
    ]);

  // Weight
  const weight = computeWeightForecast({
    history: weightRows.map((w) => ({
      dateKey: w.localDateKey,
      weightKg: Number(w.weightKg),
    })),
    targetWeightKg: profile?.targetWeightKg ?? null,
    referenceDateKey,
  });

  // Nutrition grouped by day (missing days excluded)
  const mealMap = new Map<string, DailyNutritionEntry>();
  for (const m of mealRows) {
    const prev = mealMap.get(m.localDateKey) ?? {
      dateKey: m.localDateKey,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
    };
    for (const item of m.items) {
      prev.calories += Number(item.calories);
      prev.protein += Number(item.protein);
      prev.carbs += Number(item.carbohydrates);
      prev.fat += Number(item.fat);
    }
    mealMap.set(m.localDateKey, prev);
  }
  const nutrition = computeNutritionForecast({
    dailyEntries: Array.from(mealMap.values()),
    windowDays: 14,
    calorieTarget: profile?.targetCalories ?? null,
    proteinTarget: profile?.proteinGrams ?? null,
  });

  // Hydration grouped by day
  const hydMap = new Map<string, number>();
  for (const h of hydrationRows) {
    hydMap.set(h.localDateKey, (hydMap.get(h.localDateKey) ?? 0) + h.amountMl);
  }
  const hydrationDaily: DailyHydrationEntry[] = Array.from(hydMap.entries()).map(
    ([dateKey, amountMl]) => ({ dateKey, amountMl })
  );
  const recent7Hyd = hydrationDaily.filter((d) => d.dateKey >= start7d);
  const prev7Hyd = hydrationDaily.filter((d) => d.dateKey < start7d);
  const avg = (arr: DailyHydrationEntry[]) =>
    arr.length > 0 ? arr.reduce((s, d) => s + d.amountMl, 0) / arr.length : null;

  const hydration = computeHydrationForecast({
    dailyEntries: hydrationDaily,
    windowDays: 14,
    targetMl: profile?.waterMl ?? null,
    recent7dAvgMl: avg(recent7Hyd),
    prev7dAvgMl: avg(prev7Hyd),
  });

  // Habits
  const habitRecords = habitRows.map(mapPrismaHabit);
  const checkInRecords = checkInRows.map(mapPrismaCheckIn);
  const habitMetrics = habitRecords.map((habit) =>
    calculateHabitMetrics({ habit, checkIns: checkInRecords, dateKey: referenceDateKey })
  );
  const habits = computeHabitForecast(habitMetrics);

  // Goals
  const goals = computeGoalProjections({
    goals: goalRows.map(mapPrismaGoal),
    weightForecast: weight,
    avgProteinGrams: nutrition.avgDailyProteinGrams,
    avgWaterMl: hydration.avgDailyWaterMl,
    workoutsLast7Days: workoutRows.length,
  });

  return {
    dateKey: referenceDateKey,
    workoutsLast7Days: workoutRows.length,
    weight,
    nutrition,
    hydration,
    habits,
    goals,
  };
}
