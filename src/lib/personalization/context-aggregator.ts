import "server-only";
import { prisma } from "@/lib/prisma/client";
import { getLocalDateKey, shiftLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { computeUserDailySummary } from "@/lib/intelligence/health-intelligence-engine";
import { calculateHabitMetrics } from "@/lib/coaching/habit-calculator";
import { buildDailyActionPlan } from "@/lib/coaching/daily-action-plan";
import { mapPrismaCheckIn, mapPrismaGoal, mapPrismaHabit } from "@/lib/coaching/mappers";
import { computeWeightForecast } from "@/lib/predictions/weight-forecast";
import { resolveEffectivePreferences } from "./preference-engine";
import { rankRecommendations } from "./recommendation-ranker";
import { suggestPersonalizedMeals } from "./meal-personalizer";
import { buildUnifiedDailyPlan } from "./daily-planner";
import type {
  FeedbackType,
  PersonalizationPreferenceItem,
  PersonalizedHealthContext,
  UnifiedDailyPlan,
} from "./types";

export async function loadUnifiedPersonalization(
  userId: string,
  dateKey = getLocalDateKey()
): Promise<{ context: PersonalizedHealthContext; dailyPlan: UnifiedDailyPlan }> {
  const since90d = shiftLocalDateKey(dateKey, -90);

  const [
    profile,
    summary,
    goalRows,
    habitRows,
    checkInRows,
    weightRows,
    prefRows,
    feedbackRows,
    plannedMealRows,
  ] = await Promise.all([
    prisma.userHealthProfile.findUnique({ where: { userId } }),
    computeUserDailySummary(userId, dateKey),
    prisma.userGoal.findMany({ where: { userId } }),
    prisma.userHabit.findMany({ where: { userId, status: "active" } }),
    prisma.habitCheckIn.findMany({
      where: { userId, dateKey: { gte: since90d, lte: dateKey } },
    }),
    prisma.weightLog.findMany({
      where: { userId, localDateKey: { gte: since90d, lte: dateKey } },
      orderBy: { localDateKey: "asc" },
    }),
    prisma.userPersonalizationPreference.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.recommendationFeedback.findMany({ where: { userId } }),
    prisma.plannedMeal.findMany({
      where: { dateKey, mealPlan: { userId } },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const prefItems: PersonalizationPreferenceItem[] = prefRows.map((r) => ({
    id: r.id,
    key: r.key,
    value: r.valueJson,
    source: r.source,
    confidence: r.confidence,
    isExplicit: r.isExplicit,
    enabled: r.enabled,
    updatedAt: r.updatedAt.toISOString(),
  }));

  const preferences = resolveEffectivePreferences({
    items: prefItems,
    profileFallbacks: profile
      ? {
          cuisinePreferences: profile.cuisinePreferences,
          dislikedFoods: profile.dislikedFoods,
          foodBudget: profile.foodBudget,
        }
      : null,
  });

  const feedbackByKey: Record<string, FeedbackType> = {};
  for (const fb of feedbackRows) {
    feedbackByKey[fb.recommendationKey] = fb.feedbackType as FeedbackType;
  }

  const habits = habitRows.map(mapPrismaHabit);
  const checkIns = checkInRows.map(mapPrismaCheckIn);
  const habitMetrics = habits.map((habit) =>
    calculateHabitMetrics({ habit, checkIns, dateKey })
  );

  const weightForecast = computeWeightForecast({
    history: weightRows.map((w) => ({
      dateKey: w.localDateKey,
      weightKg: Number(w.weightKg),
    })),
    targetWeightKg: profile?.targetWeightKg ?? null,
    referenceDateKey: dateKey,
  });

  const recommendations = rankRecommendations({
    candidates: summary.topInsights,
    feedbackByKey,
    limit: 3,
  });

  const mealSuggestions = suggestPersonalizedMeals({
    foodPreference: profile?.foodPreference ?? "vegetarian",
    allergies: profile?.allergies ?? [],
    dislikedFoods: preferences.foodDislikes,
    proteinRemainingGrams: summary.nutrition.proteinRemainingGrams,
    limit: 3,
  });

  const actionPlan = buildDailyActionPlan({
    habits,
    habitMetrics,
    summary,
    maxItems: 5,
  });

  const dailyPlan = buildUnifiedDailyPlan({
    dateKey,
    actionPlan,
    summary,
    habitMetrics,
    plannedMeals: plannedMealRows.map((pm) => ({
      id: pm.id,
      title: pm.title,
      mealType: pm.mealType,
      isPrepared: pm.isPrepared,
      calories: Math.round(Number(pm.calories)),
    })),
    mealSuggestions,
  });

  const context: PersonalizedHealthContext = {
    dateKey,
    profile: profile
      ? {
          displayName: profile.displayName,
          primaryGoal: profile.primaryGoal,
          foodPreference: profile.foodPreference,
          allergies: profile.allergies,
          dietaryRestrictions: profile.dietaryRestrictions,
          dislikedFoods: preferences.foodDislikes,
          cuisinePreferences: preferences.preferredCuisines,
          foodBudget: preferences.budgetPreference ?? profile.foodBudget,
          workSchedule: profile.workSchedule,
          workoutTiming: profile.workoutTiming,
          targetCalories: profile.targetCalories,
          proteinGrams: profile.proteinGrams,
          waterMl: profile.waterMl,
          dailySteps: profile.dailySteps,
          sleepHours: profile.sleepHours,
        }
      : null,
    goals: goalRows.map(mapPrismaGoal),
    preferences,
    intelligence: summary,
    weightTrend: {
      available: weightForecast.available,
      confidence: weightForecast.meta.confidence,
      slopeKgPerWeek: weightForecast.slopeKgPerWeek,
    },
    activeHabits: habitMetrics,
    recommendations,
    generatedAt: new Date().toISOString(),
  };

  return { context, dailyPlan };
}
