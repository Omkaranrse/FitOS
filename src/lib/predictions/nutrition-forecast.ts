import { computeConfidenceLevel } from "./confidence-calculator";
import { round1 } from "./prediction-safety";
import type { NutritionTrendForecast } from "./types";

export interface DailyNutritionEntry {
  dateKey: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function computeNutritionForecast(params: {
  dailyEntries: DailyNutritionEntry[];
  windowDays: number;
  calorieTarget: number | null;
  proteinTarget: number | null;
}): NutritionTrendForecast {
  const { dailyEntries, windowDays, calorieTarget, proteinTarget } = params;
  const nowIso = new Date().toISOString();
  const daysLogged = dailyEntries.length;
  const loggingConsistencyPct = Math.round((daysLogged / Math.max(1, windowDays)) * 100);

  if (daysLogged === 0) {
    return {
      available: false,
      daysLogged: 0,
      windowDays,
      avgDailyCalories: null,
      avgDailyProteinGrams: null,
      avgDailyCarbsGrams: null,
      avgDailyFatGrams: null,
      calorieTarget,
      proteinTarget,
      proteinHitRatePct: null,
      loggingConsistencyPct: 0,
      recurringGaps: ["No meal logs recorded in this window."],
      patternSummary:
        "No nutrition logs were found for this period. Unlogged days are not treated as zero intake.",
      meta: {
        predictionType: "nutrition",
        dataPeriodDays: windowDays,
        observationCount: 0,
        method: "Logged-day rolling mean (missing days excluded)",
        horizonDays: 30,
        confidence: "insufficient_data",
        confidenceReason: "No meal logs recorded in the analysis window.",
        limitations: ["Missing days are excluded rather than assumed to be zero calories."],
        generatedAt: nowIso,
      },
    };
  }

  const avgDailyCalories = Math.round(
    dailyEntries.reduce((s, d) => s + d.calories, 0) / daysLogged
  );
  const avgDailyProteinGrams = round1(
    dailyEntries.reduce((s, d) => s + d.protein, 0) / daysLogged
  );
  const avgDailyCarbsGrams = round1(
    dailyEntries.reduce((s, d) => s + d.carbs, 0) / daysLogged
  );
  const avgDailyFatGrams = round1(
    dailyEntries.reduce((s, d) => s + d.fat, 0) / daysLogged
  );

  const proteinHitRatePct =
    proteinTarget && proteinTarget > 0
      ? Math.round(
          (dailyEntries.filter((d) => d.protein >= proteinTarget * 0.9).length /
            daysLogged) *
            100
        )
      : null;

  const recurringGaps: string[] = [];
  if (proteinTarget && avgDailyProteinGrams < proteinTarget * 0.85) {
    recurringGaps.push(
      `Average logged protein (${avgDailyProteinGrams} g) is below your ${proteinTarget} g target.`
    );
  }
  if (loggingConsistencyPct < 60) {
    recurringGaps.push(
      `Meals were logged on ${daysLogged} of ${windowDays} days (${loggingConsistencyPct}%).`
    );
  }
  if (calorieTarget && Math.abs(avgDailyCalories - calorieTarget) > calorieTarget * 0.2) {
    recurringGaps.push(
      `Average logged intake (${avgDailyCalories} kcal) differs meaningfully from your ${calorieTarget} kcal target.`
    );
  }

  const conf = computeConfidenceLevel({
    observations: daysLogged,
    spanDays: windowDays,
    variabilityRatio: daysLogged >= 6 ? 0.02 : 0.06,
  });

  const patternSummary =
    recurringGaps.length > 0
      ? recurringGaps[0]
      : `Logged intake averaged ${avgDailyCalories} kcal and ${avgDailyProteinGrams} g protein across ${daysLogged} recorded day${daysLogged === 1 ? "" : "s"}.`;

  return {
    available: true,
    daysLogged,
    windowDays,
    avgDailyCalories,
    avgDailyProteinGrams,
    avgDailyCarbsGrams,
    avgDailyFatGrams,
    calorieTarget,
    proteinTarget,
    proteinHitRatePct,
    loggingConsistencyPct,
    recurringGaps,
    patternSummary,
    meta: {
      predictionType: "nutrition",
      dataPeriodDays: windowDays,
      observationCount: daysLogged,
      method: "Logged-day rolling averages (missing days excluded)",
      horizonDays: 30,
      confidence: conf.level,
      confidenceReason: conf.reason,
      limitations: [
        "Calculated only from days with meal logs; unlogged meals are excluded.",
        "Estimates reflect past logging patterns, not guaranteed future intake.",
      ],
      generatedAt: nowIso,
    },
  };
}
