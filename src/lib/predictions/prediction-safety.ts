import type { ScenarioInput } from "./types";

export const PREDICTION_DISCLAIMER =
  "Forecasts are conservative statistical estimates from your logged data — not guaranteed outcomes, medical advice, or diagnoses.";

/**
 * Prevents unsafe extreme hypothetical inputs in the What-If simulator.
 */
export function clampScenarioInput(input: ScenarioInput): ScenarioInput {
  const clamp = (v: number, min: number, max: number) =>
    Math.min(max, Math.max(min, Number.isFinite(v) ? v : min));

  return {
    proteinTargetDaysPerWeek: Math.round(clamp(input.proteinTargetDaysPerWeek, 0, 7)),
    dailyCalorieDeltaKcal: Math.round(clamp(input.dailyCalorieDeltaKcal, -500, 500)),
    extraWorkoutsPerWeek: Math.round(clamp(input.extraWorkoutsPerWeek, 0, 4)),
    hydrationTargetDaysPerWeek: Math.round(clamp(input.hydrationTargetDaysPerWeek, 0, 7)),
    habitAdherenceBoostPct: Math.round(clamp(input.habitAdherenceBoostPct, -20, 40)),
  };
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
