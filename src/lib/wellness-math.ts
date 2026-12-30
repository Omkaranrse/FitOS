import type {
  DateRangeKey,
  MacroTotals,
  MealEntry,
  WeightEntry,
  WellnessGoals,
  WorkoutEntry,
} from "@/features/wellness/types";

export function calculateMacroTotals(meals: MealEntry[]): MacroTotals {
  return meals.reduce<MacroTotals>(
    (acc, meal) => ({
      calories: acc.calories + meal.calories,
      protein: acc.protein + meal.protein,
      carbs: acc.carbs + meal.carbs,
      fat: acc.fat + meal.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

export function calculatePercentage(current: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((current / goal) * 100)));
}

export function calculateCaloriesRemaining(consumed: number, goal: number): number {
  return Math.max(0, Math.round(goal - consumed));
}

export function filterWeightByRange(
  entries: WeightEntry[],
  range: DateRangeKey
): WeightEntry[] {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const counts: Record<DateRangeKey, number> = {
    "7D": 7,
    "30D": 30,
    "90D": 90,
    "1Y": 365,
  };
  return sorted.slice(-counts[range]);
}

export function calculateWeightDelta(entries: WeightEntry[]): number {
  if (entries.length < 2) return 0;
  const first = entries[0].weightKg;
  const last = entries[entries.length - 1].weightKg;
  return Number((last - first).toFixed(1));
}

export function calculateWorkoutTotals(workouts: WorkoutEntry[]) {
  return workouts.reduce(
    (acc, w) => ({
      minutes: acc.minutes + w.durationMin,
      calories: acc.calories + w.caloriesBurned,
      count: acc.count + 1,
    }),
    { minutes: 0, calories: 0, count: 0 }
  );
}

export function calculateReadinessScore(params: {
  hydrationPct: number;
  sleepScore: number;
  activityPct: number;
  nutritionBalancePct: number;
}): number {
  const weighted =
    params.sleepScore * 0.38 +
    params.hydrationPct * 0.2 +
    params.activityPct * 0.22 +
    params.nutritionBalancePct * 0.2;
  return Math.min(100, Math.max(0, Math.round(weighted)));
}

export function calculateNutritionBalance(totals: MacroTotals, goals: WellnessGoals): number {
  const proteinRatio = Math.min(1, totals.protein / Math.max(1, goals.proteinGrams));
  const carbsRatio = Math.min(1, totals.carbs / Math.max(1, goals.carbsGrams));
  const fatRatio = Math.min(1, totals.fat / Math.max(1, goals.fatGrams));
  return Math.round(((proteinRatio + carbsRatio + fatRatio) / 3) * 100);
}
