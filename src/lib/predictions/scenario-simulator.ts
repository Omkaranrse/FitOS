import { clampScenarioInput } from "./prediction-safety";
import type { ScenarioInput, ScenarioResult } from "./types";

/**
 * Pure What-If Scenario Simulator.
 * - Never writes to PostgreSQL or mutates UserHealthProfile / logs.
 * - Strictly labels all outputs as hypothetical.
 * - Holds unmodeled variables (metabolism, water retention, sleep, stress) constant.
 */
export function simulateWhatIfScenario(params: {
  input: ScenarioInput;
  baselineCalories: number | null;
  baselineProteinHitRatePct: number | null;
  baselineWorkoutsPerWeek: number;
  baselineHydrationHitRatePct: number | null;
  baselineHabitAdherencePct: number | null;
}): ScenarioResult {
  const safe = clampScenarioInput(params.input);

  const hypotheticalProteinPct = Math.round((safe.proteinTargetDaysPerWeek / 7) * 100);
  const hypotheticalHydrationPct = Math.round((safe.hydrationTargetDaysPerWeek / 7) * 100);
  const hypotheticalWorkouts = params.baselineWorkoutsPerWeek + safe.extraWorkoutsPerWeek;
  const hypotheticalAdherence =
    params.baselineHabitAdherencePct !== null
      ? Math.min(100, Math.max(0, params.baselineHabitAdherencePct + safe.habitAdherenceBoostPct))
      : null;

  // Approximate weekly energy balance shift: intake delta * 7 + conservative ~200 kcal/extra session
  const estimatedWeeklyEnergyShiftKcal =
    safe.dailyCalorieDeltaKcal * 7 - safe.extraWorkoutsPerWeek * 200;

  const baseCal = params.baselineCalories;
  const hypoCal = baseCal !== null ? Math.max(1200, baseCal + safe.dailyCalorieDeltaKcal) : null;

  return {
    hypothetical: true,
    assumptions: [
      "All values below are hypothetical scenarios — your actual FitOS logs are unchanged.",
      "Metabolic adaptation, sleep, stress, and water retention are held constant.",
      "Each additional workout is conservatively estimated at ~200 kcal active expenditure.",
    ],
    rows: [
      {
        metric: "Daily calories (avg)",
        baseline: baseCal !== null ? `${baseCal} kcal` : "No logs",
        hypothetical:
          hypoCal !== null
            ? `${hypoCal} kcal`
            : `${safe.dailyCalorieDeltaKcal >= 0 ? "+" : ""}${safe.dailyCalorieDeltaKcal} kcal/day`,
        deltaLabel: `${safe.dailyCalorieDeltaKcal >= 0 ? "+" : ""}${safe.dailyCalorieDeltaKcal} kcal/d`,
        note: "Clamped safely to ±500 kcal/day",
      },
      {
        metric: "Protein target consistency",
        baseline:
          params.baselineProteinHitRatePct !== null
            ? `${params.baselineProteinHitRatePct}% of logged days`
            : "No logs",
        hypothetical: `${safe.proteinTargetDaysPerWeek}/7 days (${hypotheticalProteinPct}%)`,
        deltaLabel:
          params.baselineProteinHitRatePct !== null
            ? `${hypotheticalProteinPct - params.baselineProteinHitRatePct >= 0 ? "+" : ""}${hypotheticalProteinPct - params.baselineProteinHitRatePct}%`
            : `${hypotheticalProteinPct}%`,
        note: "Supports lean-mass retention & satiety",
      },
      {
        metric: "Weekly workouts",
        baseline: `${params.baselineWorkoutsPerWeek} / wk`,
        hypothetical: `${hypotheticalWorkouts} / wk`,
        deltaLabel: `+${safe.extraWorkoutsPerWeek} / wk`,
        note: "Extra sessions alone do not guarantee weight change",
      },
      {
        metric: "Hydration target days",
        baseline:
          params.baselineHydrationHitRatePct !== null
            ? `${params.baselineHydrationHitRatePct}% of logged days`
            : "No logs",
        hypothetical: `${safe.hydrationTargetDaysPerWeek}/7 days (${hypotheticalHydrationPct}%)`,
        deltaLabel:
          params.baselineHydrationHitRatePct !== null
            ? `${hypotheticalHydrationPct - params.baselineHydrationHitRatePct >= 0 ? "+" : ""}${hypotheticalHydrationPct - params.baselineHydrationHitRatePct}%`
            : `${hypotheticalHydrationPct}%`,
        note: "Tracking consistency scenario",
      },
      {
        metric: "Habit adherence",
        baseline:
          params.baselineHabitAdherencePct !== null
            ? `${params.baselineHabitAdherencePct}%`
            : "Insufficient data",
        hypothetical:
          hypotheticalAdherence !== null
            ? `${hypotheticalAdherence}%`
            : "Log check-ins first",
        deltaLabel: `${safe.habitAdherenceBoostPct >= 0 ? "+" : ""}${safe.habitAdherenceBoostPct}%`,
        note: "Incremental consistency shift",
      },
    ],
    estimatedWeeklyEnergyShiftKcal,
    qualitativeNote:
      safe.extraWorkoutsPerWeek > 0 || safe.proteinTargetDaysPerWeek >= 5
        ? "Small, repeatable improvements in protein consistency and weekly movement generally support steadier long-term progress better than aggressive short-term cuts."
        : "Adjust any slider to explore how realistic habit changes compare against your current baseline.",
    limitations: [
      "Simulated weekly energy shifts are rough planning guides, not guaranteed weight change.",
      "Do not use extreme deficits or sudden training spikes.",
    ],
    generatedAt: new Date().toISOString(),
  };
}
