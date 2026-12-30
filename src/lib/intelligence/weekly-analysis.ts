import { shiftLocalDateKey } from "../../features/nutrition/services/nutrition-calculator";
import { round1, roundInt, safePctChange } from "./insight-safety";
import { selectNextBestActions } from "./insight-prioritizer";
import type {
  HealthInsightCandidate,
  IntelligenceDataSnapshot,
  WeeklyChartDay,
  WeeklyHealthReport,
  WeeklyPeriodMetrics,
} from "./types";

function formatShortDayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
}

function computePeriodMetrics(params: {
  startDateKey: string;
  endDateKey: string;
  snapshot: IntelligenceDataSnapshot;
}): WeeklyPeriodMetrics {
  const { startDateKey, endDateKey, snapshot } = params;
  const { profile, meals, hydrations, weights, workouts, sleeps } = snapshot;

  const periodMeals = meals.filter(
    (m) => m.localDateKey >= startDateKey && m.localDateKey <= endDateKey
  );
  const caloriesByDay = new Map<string, number>();
  const proteinByDay = new Map<string, number>();
  for (const m of periodMeals) {
    caloriesByDay.set(m.localDateKey, (caloriesByDay.get(m.localDateKey) ?? 0) + m.calories);
    proteinByDay.set(m.localDateKey, (proteinByDay.get(m.localDateKey) ?? 0) + m.protein);
  }
  const nutritionDaysLogged = caloriesByDay.size;
  const avgDailyCalories =
    nutritionDaysLogged > 0
      ? roundInt(
          Array.from(caloriesByDay.values()).reduce((s, v) => s + v, 0) / nutritionDaysLogged
        )
      : null;
  const avgDailyProteinGrams =
    nutritionDaysLogged > 0
      ? round1(
          Array.from(proteinByDay.values()).reduce((s, v) => s + v, 0) / nutritionDaysLogged
        )
      : null;
  const proteinTargetHitDays =
    profile?.proteinGrams
      ? Array.from(proteinByDay.values()).filter((p) => p >= profile.proteinGrams * 0.9).length
      : 0;

  const periodHydration = hydrations.filter(
    (h) => h.localDateKey >= startDateKey && h.localDateKey <= endDateKey
  );
  const waterByDay = new Map<string, number>();
  for (const h of periodHydration) {
    waterByDay.set(h.localDateKey, (waterByDay.get(h.localDateKey) ?? 0) + h.amountMl);
  }
  const hydrationDaysLogged = waterByDay.size;
  const avgDailyWaterMl =
    hydrationDaysLogged > 0
      ? roundInt(
          Array.from(waterByDay.values()).reduce((s, v) => s + v, 0) / hydrationDaysLogged
        )
      : null;
  const hydrationTargetHitDays =
    profile?.waterMl
      ? Array.from(waterByDay.values()).filter((w) => w >= profile.waterMl * 0.9).length
      : 0;

  const periodWorkouts = workouts.filter(
    (w) => w.localDateKey >= startDateKey && w.localDateKey <= endDateKey
  );
  const workoutsCount = periodWorkouts.length;
  const totalWorkoutMinutes = periodWorkouts.reduce((s, w) => s + w.durationMin, 0);

  const periodSleep = sleeps.filter(
    (s) => s.localDateKey >= startDateKey && s.localDateKey <= endDateKey
  );
  const sleepDaysLogged = periodSleep.length;
  const avgSleepHours =
    sleepDaysLogged > 0
      ? round1(periodSleep.reduce((s, d) => s + d.durationHours, 0) / sleepDaysLogged)
      : null;

  const periodWeights = weights
    .filter((w) => w.localDateKey >= startDateKey && w.localDateKey <= endDateKey)
    .sort((a, b) => a.localDateKey.localeCompare(b.localDateKey));
  const weightStartKg = periodWeights[0]?.weightKg ?? null;
  const weightEndKg =
    periodWeights.length > 0 ? periodWeights[periodWeights.length - 1].weightKg : null;
  const weightDeltaKg =
    periodWeights.length >= 2 && weightStartKg !== null && weightEndKg !== null
      ? round1(weightEndKg - weightStartKg)
      : null;

  return {
    startDateKey,
    endDateKey,
    nutritionDaysLogged,
    avgDailyCalories,
    avgDailyProteinGrams,
    proteinTargetHitDays,
    hydrationDaysLogged,
    avgDailyWaterMl,
    hydrationTargetHitDays,
    workoutsCount,
    totalWorkoutMinutes,
    sleepDaysLogged,
    avgSleepHours,
    weightStartKg,
    weightEndKg,
    weightDeltaKg,
  };
}

export function generateWeeklyHealthReport(
  snapshot: IntelligenceDataSnapshot
): WeeklyHealthReport {
  const weekEndKey = snapshot.dateKey;
  const weekStartKey = shiftLocalDateKey(weekEndKey, -6);
  const previousWeekEndKey = shiftLocalDateKey(weekStartKey, -1);
  const previousWeekStartKey = shiftLocalDateKey(previousWeekEndKey, -6);

  const currentPeriod = computePeriodMetrics({
    startDateKey: weekStartKey,
    endDateKey: weekEndKey,
    snapshot,
  });
  const previousPeriod = computePeriodMetrics({
    startDateKey: previousWeekStartKey,
    endDateKey: previousWeekEndKey,
    snapshot,
  });

  const comparisons = {
    caloriesPctChange: safePctChange(
      currentPeriod.avgDailyCalories,
      previousPeriod.avgDailyCalories
    ),
    proteinPctChange: safePctChange(
      currentPeriod.avgDailyProteinGrams,
      previousPeriod.avgDailyProteinGrams
    ),
    waterPctChange: safePctChange(
      currentPeriod.avgDailyWaterMl,
      previousPeriod.avgDailyWaterMl
    ),
    workoutMinutesPctChange: safePctChange(
      currentPeriod.totalWorkoutMinutes > 0 ? currentPeriod.totalWorkoutMinutes : null,
      previousPeriod.totalWorkoutMinutes > 0 ? previousPeriod.totalWorkoutMinutes : null
    ),
    sleepHoursDelta:
      currentPeriod.avgSleepHours !== null && previousPeriod.avgSleepHours !== null
        ? round1(currentPeriod.avgSleepHours - previousPeriod.avgSleepHours)
        : null,
  };

  const dailySeries: WeeklyChartDay[] = [];
  for (let i = 0; i < 7; i++) {
    const dk = shiftLocalDateKey(weekStartKey, i);
    const dayMeals = snapshot.meals.filter((m) => m.localDateKey === dk);
    const dayHydration = snapshot.hydrations.filter((h) => h.localDateKey === dk);
    const dayWorkouts = snapshot.workouts.filter((w) => w.localDateKey === dk);
    const daySleep = snapshot.sleeps.find((s) => s.localDateKey === dk);
    const dayWeight = snapshot.weights.find((w) => w.localDateKey === dk);

    dailySeries.push({
      dateKey: dk,
      label: formatShortDayLabel(dk),
      calories:
        dayMeals.length > 0
          ? roundInt(dayMeals.reduce((s, m) => s + m.calories, 0))
          : null,
      protein:
        dayMeals.length > 0
          ? round1(dayMeals.reduce((s, m) => s + m.protein, 0))
          : null,
      waterMl:
        dayHydration.length > 0
          ? dayHydration.reduce((s, h) => s + h.amountMl, 0)
          : null,
      workoutMinutes:
        dayWorkouts.length > 0
          ? dayWorkouts.reduce((s, w) => s + w.durationMin, 0)
          : null,
      sleepHours: daySleep ? daySleep.durationHours : null,
      weightKg: dayWeight ? dayWeight.weightKg : null,
    });
  }

  const achievements: string[] = [];
  if (currentPeriod.nutritionDaysLogged >= 5) {
    achievements.push(`Logged meals on ${currentPeriod.nutritionDaysLogged} of 7 days.`);
  }
  if (currentPeriod.proteinTargetHitDays >= 3) {
    achievements.push(`Hit protein target on ${currentPeriod.proteinTargetHitDays} days.`);
  }
  if (currentPeriod.hydrationTargetHitDays >= 4) {
    achievements.push(`Reached daily hydration target on ${currentPeriod.hydrationTargetHitDays} days.`);
  }
  if (currentPeriod.workoutsCount >= 3) {
    achievements.push(
      `Completed ${currentPeriod.workoutsCount} workouts (${currentPeriod.totalWorkoutMinutes} min total).`
    );
  }
  if (currentPeriod.sleepDaysLogged >= 5) {
    achievements.push(`Tracked sleep on ${currentPeriod.sleepDaysLogged} of 7 nights.`);
  }

  const areasNeedingAttention: string[] = [];
  const candidates: HealthInsightCandidate[] = [];

  if (
    snapshot.profile?.proteinGrams &&
    currentPeriod.avgDailyProteinGrams !== null &&
    currentPeriod.avgDailyProteinGrams < snapshot.profile.proteinGrams * 0.85
  ) {
    areasNeedingAttention.push(
      `Average protein (${currentPeriod.avgDailyProteinGrams} g) is below your ${snapshot.profile.proteinGrams} g target.`
    );
    candidates.push({
      id: `weekly-protein-${weekEndKey}`,
      category: "nutrition",
      title: "Raise weekly protein consistency",
      factualSummary: `7-day logged protein averaged ${currentPeriod.avgDailyProteinGrams} g vs ${snapshot.profile.proteinGrams} g target.`,
      actualValue: currentPeriod.avgDailyProteinGrams,
      targetValue: snapshot.profile.proteinGrams,
      unit: "g",
      priority: "high",
      evidence: [`${currentPeriod.nutritionDaysLogged} days logged`],
      recommendedAction: "Pre-plan one high-protein staple meal per day.",
      destination: "/meal-planner",
    });
  }

  if (currentPeriod.hydrationDaysLogged < 4) {
    areasNeedingAttention.push(
      `Hydration was logged on ${currentPeriod.hydrationDaysLogged} of 7 days.`
    );
    candidates.push({
      id: `weekly-hydration-${weekEndKey}`,
      category: "hydration",
      title: "Log hydration more consistently",
      factualSummary: `Hydration logs were present on ${currentPeriod.hydrationDaysLogged} of 7 days.`,
      priority: "medium",
      evidence: [`${currentPeriod.hydrationDaysLogged}/7 days logged`],
      recommendedAction: "Use quick water buttons after meals to build a steady habit.",
      destination: "/water",
    });
  }

  if (currentPeriod.workoutsCount < 2) {
    areasNeedingAttention.push(
      `Only ${currentPeriod.workoutsCount} workout${currentPeriod.workoutsCount === 1 ? "" : "s"} logged this week.`
    );
    candidates.push({
      id: `weekly-activity-${weekEndKey}`,
      category: "activity",
      title: "Schedule manageable weekly movement",
      factualSummary: `${currentPeriod.workoutsCount} workout${currentPeriod.workoutsCount === 1 ? "" : "s"} logged (${currentPeriod.totalWorkoutMinutes} min) during ${weekStartKey} to ${weekEndKey}.`,
      priority: "medium",
      evidence: [`${currentPeriod.totalWorkoutMinutes} active min logged`],
      recommendedAction: "Aim for two short sessions you enjoy this coming week.",
      destination: "/activity",
    });
  }

  if (currentPeriod.sleepDaysLogged === 0) {
    areasNeedingAttention.push("No sleep records logged this week.");
    candidates.push({
      id: `weekly-sleep-${weekEndKey}`,
      category: "sleep",
      title: "Start tracking sleep duration",
      factualSummary: "Sleep data is unavailable for this 7-day window.",
      priority: "low",
      evidence: ["0 sleep logs recorded"],
      recommendedAction: "Record bedtime and wake time for a few nights to unlock trends.",
      destination: "/sleep",
    });
  }

  const dataGaps: string[] = [];
  if (currentPeriod.nutritionDaysLogged < 7) {
    dataGaps.push(`Nutrition logged on ${currentPeriod.nutritionDaysLogged}/7 days.`);
  }
  if (currentPeriod.hydrationDaysLogged < 7) {
    dataGaps.push(`Hydration logged on ${currentPeriod.hydrationDaysLogged}/7 days.`);
  }
  if (currentPeriod.sleepDaysLogged < 7) {
    dataGaps.push(`Sleep logged on ${currentPeriod.sleepDaysLogged}/7 days.`);
  }
  dataGaps.push("Daily step counts are not stored in cloud tracking.");

  return {
    weekStartKey,
    weekEndKey,
    previousWeekStartKey,
    previousWeekEndKey,
    generatedAt: new Date().toISOString(),
    currentPeriod,
    previousPeriod,
    comparisons,
    dailySeries,
    achievements,
    areasNeedingAttention,
    recommendations: selectNextBestActions(candidates, 3),
    dataGaps,
  };
}
