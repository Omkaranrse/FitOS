import type { DailyActionItem, HabitMetrics } from "../coaching/types";
import type { DailyIntelligenceSummary } from "../intelligence/types";
import type { MealSuggestion, UnifiedDailyPlan } from "./types";

export function buildUnifiedDailyPlan(params: {
  dateKey: string;
  actionPlan: DailyActionItem[];
  summary: DailyIntelligenceSummary;
  habitMetrics: HabitMetrics[];
  plannedMeals: Array<{
    id: string;
    title: string;
    mealType: string;
    isPrepared: boolean;
    calories: number;
  }>;
  mealSuggestions: MealSuggestion[];
}): UnifiedDailyPlan {
  const { dateKey, actionPlan, summary, habitMetrics, plannedMeals, mealSuggestions } = params;

  const scheduledToday = habitMetrics.filter((h) => h.isScheduledToday);
  const restDayCount = habitMetrics.filter((h) => !h.isScheduledToday).length;

  return {
    dateKey,
    priorities: actionPlan.slice(0, 3),
    nutrition: {
      caloriesConsumed: summary.nutrition.caloriesConsumed,
      calorieTarget: summary.nutrition.calorieTarget,
      proteinGrams: summary.nutrition.proteinGrams,
      proteinTarget: summary.nutrition.proteinTarget,
      proteinRemainingGrams: summary.nutrition.proteinRemainingGrams,
      plannedMeals,
      suggestions: mealSuggestions,
    },
    hydration: {
      waterMlToday: summary.hydration.waterMlToday,
      targetMl: summary.hydration.targetMl,
      completionPct: summary.hydration.completionPct,
    },
    movement: {
      workoutsToday: summary.activity.workoutsToday,
      workoutsLast7Days: summary.activity.workoutsLast7Days,
      minutesLast7Days: summary.activity.minutesLast7Days,
      stepsAvailable: false,
    },
    habits: {
      scheduledToday,
      restDayCount,
    },
    recovery: {
      sleepAvailable: summary.sleep.available,
      latestDurationHours: summary.sleep.latestDurationHours,
      targetHours: summary.sleep.targetHours,
    },
    generatedAt: new Date().toISOString(),
  };
}
