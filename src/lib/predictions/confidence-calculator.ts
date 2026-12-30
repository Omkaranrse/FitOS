import type { ConfidenceLevel, ForecastHorizonDays } from "./types";

/**
 * Conservative confidence scorer. Never marks a forecast as "higher" solely
 * because regression returned a number.
 */
export function computeConfidenceLevel(params: {
  observations: number;
  spanDays: number;
  variabilityRatio?: number;
  horizonDays?: ForecastHorizonDays | null;
}): { level: ConfidenceLevel; reason: string } {
  const { observations, spanDays, variabilityRatio = 0.02, horizonDays = null } = params;

  if (observations < 3) {
    return {
      level: "insufficient_data",
      reason: `Only ${observations} observation${observations === 1 ? "" : "s"} logged (at least 3 required).`,
    };
  }

  // Long horizons naturally carry more uncertainty
  const longHorizon = horizonDays !== null && horizonDays >= 90;

  if (observations < 6 || spanDays < 10 || variabilityRatio > 0.08) {
    return {
      level: "low",
      reason: `Limited history (${observations} logs over ${Math.max(1, spanDays)} days) or notable day-to-day variability.`,
    };
  }

  if (observations >= 14 && spanDays >= 21 && variabilityRatio <= 0.03 && !longHorizon) {
    return {
      level: "higher",
      reason: `Consistent dataset (${observations} logs across ${spanDays} days with low variability).`,
    };
  }

  return {
    level: "moderate",
    reason: longHorizon
      ? `Reasonable baseline (${observations} logs), capped at moderate confidence for a 90-day horizon.`
      : `Solid baseline (${observations} logs over ${spanDays} days); future habits still affect outcomes.`,
  };
}
