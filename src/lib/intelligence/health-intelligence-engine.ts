import "server-only";
import { prisma } from "@/lib/prisma/client";
import { getLocalDateKey, shiftLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { generateDailyIntelligenceSummary } from "./insight-generator";
import { generateWeeklyHealthReport } from "./weekly-analysis";
import type {
  DailyIntelligenceSummary,
  IntelligenceDataSnapshot,
  WeeklyHealthReport,
} from "./types";

/**
 * Fetches strictly user-scoped health records from PostgreSQL for a 14-day window
 * ending on `dateKey` so both daily and week-over-week analytics use identical,
 * authoritative data with no mock fallback.
 */
export async function loadUserIntelligenceSnapshot(
  userId: string,
  dateKey = getLocalDateKey()
): Promise<IntelligenceDataSnapshot> {
  const start14dKey = shiftLocalDateKey(dateKey, -13);

  const [profile, meals, hydrations, weights, workouts, sleeps] = await Promise.all([
    prisma.userHealthProfile.findUnique({ where: { userId } }),
    prisma.mealLog.findMany({
      where: { userId, localDateKey: { gte: start14dKey, lte: dateKey } },
      include: { items: true },
      orderBy: { loggedAt: "desc" },
    }),
    prisma.hydrationLog.findMany({
      where: { userId, localDateKey: { gte: start14dKey, lte: dateKey } },
      orderBy: { loggedAt: "desc" },
    }),
    prisma.weightLog.findMany({
      where: { userId, localDateKey: { gte: shiftLocalDateKey(dateKey, -60), lte: dateKey } },
      orderBy: { localDateKey: "desc" },
      take: 30,
    }),
    prisma.workoutLog.findMany({
      where: { userId, localDateKey: { gte: start14dKey, lte: dateKey } },
      orderBy: { loggedAt: "desc" },
    }),
    prisma.sleepLog.findMany({
      where: { userId, localDateKey: { gte: start14dKey, lte: dateKey } },
      orderBy: { localDateKey: "desc" },
    }),
  ]);

  return {
    dateKey,
    profile: profile
      ? {
          displayName: profile.displayName,
          age: profile.age,
          heightCm: profile.heightCm,
          weightKg: profile.weightKg,
          targetWeightKg: profile.targetWeightKg,
          primaryGoal: profile.primaryGoal,
          activityLevel: profile.activityLevel,
          foodPreference: profile.foodPreference,
          allergies: profile.allergies,
          dietaryRestrictions: profile.dietaryRestrictions,
          cuisinePreferences: profile.cuisinePreferences,
          targetCalories: profile.targetCalories,
          proteinGrams: profile.proteinGrams,
          carbsGrams: profile.carbsGrams,
          fatGrams: profile.fatGrams,
          waterMl: profile.waterMl,
          dailySteps: profile.dailySteps,
          sleepHours: profile.sleepHours,
        }
      : null,
    meals: meals.map((m) => ({
      localDateKey: m.localDateKey,
      mealType: m.mealType,
      loggedAt: m.loggedAt.toISOString(),
      calories: m.items.reduce((s, i) => s + Number(i.calories), 0),
      protein: m.items.reduce((s, i) => s + Number(i.protein), 0),
      carbs: m.items.reduce((s, i) => s + Number(i.carbohydrates), 0),
      fat: m.items.reduce((s, i) => s + Number(i.fat), 0),
      fiber: m.items.reduce((s, i) => s + Number(i.fiber), 0),
    })),
    hydrations: hydrations.map((h) => ({
      localDateKey: h.localDateKey,
      amountMl: h.amountMl,
    })),
    weights: weights.map((w) => ({
      localDateKey: w.localDateKey,
      weightKg: Number(w.weightKg),
      bodyFatPct: w.bodyFatPct !== null ? Number(w.bodyFatPct) : null,
      muscleMassKg: w.muscleMassKg !== null ? Number(w.muscleMassKg) : null,
    })),
    workouts: workouts.map((w) => ({
      localDateKey: w.localDateKey,
      title: w.title,
      type: w.type,
      durationMin: w.durationMin,
      caloriesBurned: w.caloriesBurned,
      intensity: w.intensity,
    })),
    sleeps: sleeps.map((s) => ({
      localDateKey: s.localDateKey,
      durationHours: Number(s.durationHours),
      score: s.score,
    })),
  };
}

export async function computeUserDailySummary(
  userId: string,
  dateKey?: string
): Promise<DailyIntelligenceSummary> {
  const snapshot = await loadUserIntelligenceSnapshot(userId, dateKey);
  return generateDailyIntelligenceSummary(snapshot);
}

export async function computeUserWeeklyReport(
  userId: string,
  weekEndDateKey?: string
): Promise<WeeklyHealthReport> {
  const snapshot = await loadUserIntelligenceSnapshot(userId, weekEndDateKey);
  return generateWeeklyHealthReport(snapshot);
}
