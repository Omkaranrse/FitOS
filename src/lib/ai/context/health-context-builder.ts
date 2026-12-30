import "server-only";
import { prisma } from "@/lib/prisma/client";
import { getLocalDateKey, shiftLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import type { HealthContext } from "../types";

/**
 * Retrieves compact, PII-minimized health context strictly scoped to `userId`.
 * Never mixes mock data and explicitly distinguishes missing sections from zero.
 */
export async function buildUserHealthContext(
  userId: string,
  dateKey = getLocalDateKey()
): Promise<HealthContext> {
  const sevenDaysAgoKey = shiftLocalDateKey(dateKey, -6);

  const [profile, meals7d, hydrationsToday, weights, workouts7d, sleeps7d, latestPlan] =
    await Promise.all([
      prisma.userHealthProfile.findUnique({ where: { userId } }),
      prisma.mealLog.findMany({
        where: { userId, localDateKey: { gte: sevenDaysAgoKey, lte: dateKey } },
        include: { items: true },
        orderBy: { loggedAt: "desc" },
        take: 60,
      }),
      prisma.hydrationLog.findMany({
        where: { userId, localDateKey: dateKey },
      }),
      prisma.weightLog.findMany({
        where: { userId },
        orderBy: { localDateKey: "desc" },
        take: 2,
      }),
      prisma.workoutLog.findMany({
        where: { userId, localDateKey: { gte: sevenDaysAgoKey, lte: dateKey } },
        orderBy: { loggedAt: "desc" },
        take: 20,
      }),
      prisma.sleepLog.findMany({
        where: { userId, localDateKey: { gte: sevenDaysAgoKey, lte: dateKey } },
        orderBy: { localDateKey: "desc" },
        take: 7,
      }),
      prisma.mealPlan.findFirst({
        where: { userId },
        include: {
          plannedMeals: true,
          groceryList: { include: { items: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

  const availableSections: string[] = [];
  const missingSections: string[] = [];

  const profileCtx: HealthContext["profile"] = profile
    ? {
        age: profile.age,
        heightCm: profile.heightCm,
        weightKg: profile.weightKg,
        targetWeightKg: profile.targetWeightKg,
        primaryGoal: profile.primaryGoal,
        activityLevel: profile.activityLevel,
        foodPreference: profile.foodPreference,
        eggsPreference: profile.eggsPreference,
        allergies: profile.allergies,
        dietaryRestrictions: profile.dietaryRestrictions,
        cuisinePreferences: profile.cuisinePreferences,
        schedule: profile.workSchedule,
      }
    : null;

  const targetsCtx: HealthContext["targets"] = profile
    ? {
        calories: profile.targetCalories,
        proteinGrams: profile.proteinGrams,
        carbsGrams: profile.carbsGrams,
        fatGrams: profile.fatGrams,
        waterMl: profile.waterMl,
        dailySteps: profile.dailySteps,
        sleepHours: profile.sleepHours,
      }
    : null;

  if (profileCtx) availableSections.push("profile", "targets");
  else missingSections.push("profile", "targets");

  const todaysMeals = meals7d.filter((m) => m.localDateKey === dateKey);
  const nutritionCtx: HealthContext["nutrition"] =
    meals7d.length > 0
      ? {
          mealsLoggedToday: todaysMeals.length,
          caloriesToday: Math.round(
            todaysMeals.flatMap((m) => m.items).reduce((s, i) => s + Number(i.calories), 0)
          ),
          proteinToday: Math.round(
            todaysMeals.flatMap((m) => m.items).reduce((s, i) => s + Number(i.protein), 0) * 10
          ) / 10,
          carbsToday: Math.round(
            todaysMeals.flatMap((m) => m.items).reduce((s, i) => s + Number(i.carbohydrates), 0) * 10
          ) / 10,
          fatToday: Math.round(
            todaysMeals.flatMap((m) => m.items).reduce((s, i) => s + Number(i.fat), 0) * 10
          ) / 10,
          fiberToday: Math.round(
            todaysMeals.flatMap((m) => m.items).reduce((s, i) => s + Number(i.fiber), 0) * 10
          ) / 10,
          recentMealNames: meals7d
            .flatMap((m) => m.items.map((i) => i.foodNameSnapshot))
            .slice(0, 8),
          weeklyAvgCalories: (() => {
            const byDay = new Map<string, number>();
            for (const m of meals7d) {
              const c = m.items.reduce((s, i) => s + Number(i.calories), 0);
              byDay.set(m.localDateKey, (byDay.get(m.localDateKey) ?? 0) + c);
            }
            if (byDay.size === 0) return null;
            const total = Array.from(byDay.values()).reduce((a, b) => a + b, 0);
            return Math.round(total / byDay.size);
          })(),
        }
      : null;

  if (nutritionCtx) availableSections.push("nutrition");
  else missingSections.push("nutrition");

  const hydrationCtx: HealthContext["hydration"] =
    hydrationsToday.length > 0
      ? {
          waterMlToday: hydrationsToday.reduce((s, h) => s + h.amountMl, 0),
          entriesToday: hydrationsToday.length,
        }
      : null;

  if (hydrationCtx) availableSections.push("hydration");
  else missingSections.push("hydration");

  const bodyCtx: HealthContext["body"] =
    weights.length > 0
      ? {
          latestWeightKg: Number(weights[0].weightKg),
          previousWeightKg: weights[1] ? Number(weights[1].weightKg) : null,
          deltaKg: weights[1]
            ? Number((Number(weights[0].weightKg) - Number(weights[1].weightKg)).toFixed(1))
            : null,
          latestDateKey: weights[0].localDateKey,
        }
      : null;

  if (bodyCtx) availableSections.push("body");
  else missingSections.push("body");

  const activityCtx: HealthContext["activity"] =
    workouts7d.length > 0
      ? {
          workoutsLast7Days: workouts7d.length,
          minutesLast7Days: workouts7d.reduce((s, w) => s + w.durationMin, 0),
          recentTitles: workouts7d.slice(0, 5).map((w) => w.title),
        }
      : null;

  if (activityCtx) availableSections.push("activity");
  else missingSections.push("activity");

  const sleepCtx: HealthContext["sleep"] =
    sleeps7d.length > 0
      ? {
          latestDurationHours: Number(sleeps7d[0].durationHours),
          latestScore: sleeps7d[0].score,
          avgDurationLast7Days: Number(
            (
              sleeps7d.reduce((s, d) => s + Number(d.durationHours), 0) / sleeps7d.length
            ).toFixed(1)
          ),
        }
      : null;

  if (sleepCtx) availableSections.push("sleep");
  else missingSections.push("sleep");

  const mealPlanCtx: HealthContext["mealPlan"] = latestPlan
    ? {
        name: latestPlan.name,
        durationDays: latestPlan.durationDays,
        plannedMealsCount: latestPlan.plannedMeals.length,
        preparedCount: latestPlan.plannedMeals.filter((m) => m.isPrepared).length,
        groceryPurchasedCount:
          latestPlan.groceryList?.items.filter((i) => i.isPurchased).length ?? 0,
        groceryTotalCount: latestPlan.groceryList?.items.length ?? 0,
      }
    : null;

  if (mealPlanCtx) availableSections.push("mealPlan");
  else missingSections.push("mealPlan");

  return {
    dateKey,
    generatedAt: new Date().toISOString(),
    profile: profileCtx,
    targets: targetsCtx,
    nutrition: nutritionCtx,
    hydration: hydrationCtx,
    body: bodyCtx,
    activity: activityCtx,
    sleep: sleepCtx,
    mealPlan: mealPlanCtx,
    availableSections,
    missingSections,
  };
}
