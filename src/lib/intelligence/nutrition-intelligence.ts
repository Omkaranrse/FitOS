import { round1, roundInt, safeCompletionPct } from "./insight-safety";
import type {
  HealthInsightCandidate,
  IntelligenceMealInput,
  IntelligenceProfileInput,
  NutritionDailyAnalysis,
} from "./types";

export function analyzeDailyNutrition(params: {
  dateKey: string;
  meals: IntelligenceMealInput[];
  profile: IntelligenceProfileInput | null;
  windowStartKey: string;
}): NutritionDailyAnalysis {
  const { dateKey, meals, profile, windowStartKey } = params;
  const todaysMeals = meals.filter((m) => m.localDateKey === dateKey);
  const windowMeals = meals.filter(
    (m) => m.localDateKey >= windowStartKey && m.localDateKey <= dateKey
  );
  const loggedDaysSet = new Set(windowMeals.map((m) => m.localDateKey));

  const calorieTarget = profile?.targetCalories ?? null;
  const proteinTarget = profile?.proteinGrams ?? null;
  const carbsTarget = profile?.carbsGrams ?? null;
  const fatTarget = profile?.fatGrams ?? null;

  const caloriesConsumed = roundInt(todaysMeals.reduce((sum, m) => sum + m.calories, 0));
  const proteinGrams = round1(todaysMeals.reduce((sum, m) => sum + m.protein, 0));
  const carbsGrams = round1(todaysMeals.reduce((sum, m) => sum + m.carbs, 0));
  const fatGrams = round1(todaysMeals.reduce((sum, m) => sum + m.fat, 0));
  const fiberGrams = round1(todaysMeals.reduce((sum, m) => sum + m.fiber, 0));

  const mealDistribution: Record<string, number> = {};
  for (const m of todaysMeals) {
    const key = m.mealType || "other";
    mealDistribution[key] = roundInt((mealDistribution[key] ?? 0) + m.calories);
  }

  const available = todaysMeals.length > 0;
  const insights: HealthInsightCandidate[] = [];

  if (!available) {
    insights.push({
      id: `nutrition-gap-${dateKey}`,
      category: "consistency",
      title: "No meals logged today",
      factualSummary:
        "No meal entries are recorded for today yet. Unlogged meals are not assumed to mean zero intake.",
      priority: "medium",
      evidence: [`0 meal logs recorded for ${dateKey}`, `${loggedDaysSet.size} of 7 days logged`],
      recommendedAction: "Log your next meal to keep calorie and macro guidance accurate.",
      destination: "/nutrition",
    });

    return {
      available: false,
      mealsLogged: 0,
      caloriesConsumed: 0,
      calorieTarget,
      calorieDelta: null,
      proteinGrams: 0,
      proteinTarget,
      proteinRemainingGrams: proteinTarget,
      proteinPct: proteinTarget ? 0 : null,
      carbsGrams: 0,
      carbsTarget,
      fatGrams: 0,
      fatTarget,
      fiberGrams: 0,
      mealDistribution,
      loggedDaysInWindow: loggedDaysSet.size,
      insights,
    };
  }

  const proteinPct = safeCompletionPct(proteinGrams, proteinTarget);
  const proteinRemainingGrams =
    proteinTarget !== null ? round1(Math.max(0, proteinTarget - proteinGrams)) : null;
  const calorieDelta = calorieTarget !== null ? roundInt(caloriesConsumed - calorieTarget) : null;

  if (proteinTarget !== null && proteinRemainingGrams !== null && proteinPct !== null) {
    if (proteinPct < 75) {
      insights.push({
        id: `nutrition-protein-gap-${dateKey}`,
        category: "nutrition",
        title: "Protein intake below daily target",
        factualSummary: `Your logged protein intake is ${proteinGrams} g against a ${proteinTarget} g target (${proteinPct}%). You have approximately ${proteinRemainingGrams} g remaining.`,
        actualValue: proteinGrams,
        targetValue: proteinTarget,
        unit: "g",
        priority: proteinPct < 50 ? "high" : "medium",
        evidence: [
          `${todaysMeals.length} meal log${todaysMeals.length === 1 ? "" : "s"} recorded today`,
          `Logged protein: ${proteinGrams} g / ${proteinTarget} g`,
        ],
        recommendedAction:
          "Consider adding a protein-rich food that fits your dietary preference to your next meal.",
        destination: "/nutrition",
      });
    } else if (proteinPct >= 90) {
      insights.push({
        id: `nutrition-protein-win-${dateKey}`,
        category: "nutrition",
        title: "On track with protein target",
        factualSummary: `You have logged ${proteinGrams} g of protein against your ${proteinTarget} g target (${proteinPct}%).`,
        actualValue: proteinGrams,
        targetValue: proteinTarget,
        unit: "g",
        priority: "low",
        evidence: [`Logged protein: ${proteinGrams} g / ${proteinTarget} g`],
        recommendedAction: "Maintain steady protein pacing across meals.",
        destination: "/nutrition",
      });
    }
  }

  if (calorieTarget !== null && calorieDelta !== null) {
    const absDiff = Math.abs(calorieDelta);
    const pctDiff = calorieTarget > 0 ? Math.round((absDiff / calorieTarget) * 100) : 0;
    if (pctDiff >= 20 && todaysMeals.length >= 2) {
      insights.push({
        id: `nutrition-calorie-delta-${dateKey}`,
        category: "nutrition",
        title:
          calorieDelta > 0
            ? "Calories above daily target"
            : "Calories below daily target",
        factualSummary:
          calorieDelta > 0
            ? `Logged intake is ${caloriesConsumed} kcal, which is ${calorieDelta} kcal above your ${calorieTarget} kcal target.`
            : `Logged intake is ${caloriesConsumed} kcal across ${todaysMeals.length} meals, ${absDiff} kcal below your ${calorieTarget} kcal target.`,
        actualValue: caloriesConsumed,
        targetValue: calorieTarget,
        unit: "kcal",
        priority: calorieDelta > 0 ? "medium" : "low",
        evidence: [
          `Logged calories: ${caloriesConsumed} kcal`,
          `Daily target: ${calorieTarget} kcal`,
        ],
        recommendedAction:
          calorieDelta > 0
            ? "Review portion sizes or plan balanced meals for tomorrow."
            : "If you still have meals left today, aim for balanced nutrient-dense choices.",
        destination: "/meal-planner",
      });
    }
  }

  return {
    available: true,
    mealsLogged: todaysMeals.length,
    caloriesConsumed,
    calorieTarget,
    calorieDelta,
    proteinGrams,
    proteinTarget,
    proteinRemainingGrams,
    proteinPct,
    carbsGrams,
    carbsTarget,
    fatGrams,
    fatTarget,
    fiberGrams,
    mealDistribution,
    loggedDaysInWindow: loggedDaysSet.size,
    insights,
  };
}
