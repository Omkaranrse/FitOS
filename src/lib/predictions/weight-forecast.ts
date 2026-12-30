import { shiftLocalDateKey } from "../../features/nutrition/services/nutrition-calculator";
import { computeConfidenceLevel } from "./confidence-calculator";
import { round1, round2 } from "./prediction-safety";
import type {
  ForecastHorizonDays,
  WeightForecast,
  WeightHistoryPoint,
  WeightProjectionPoint,
} from "./types";

function daysBetween(startKey: string, endKey: string): number {
  const s = Date.parse(`${startKey}T00:00:00Z`);
  const e = Date.parse(`${endKey}T00:00:00Z`);
  if (Number.isNaN(s) || Number.isNaN(e)) return 0;
  return Math.round((e - s) / 86_400_000);
}

function formatAxisLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Deterministic linear-trend weight projection with capped conservative slope
 * (±1.0 kg/week max extrapolation) and expanding residual uncertainty bands.
 * Requires >= 3 logged weigh-ins.
 */
export function computeWeightForecast(params: {
  history: WeightHistoryPoint[];
  targetWeightKg: number | null;
  referenceDateKey: string;
}): WeightForecast {
  const sorted = [...params.history].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  const nowIso = new Date().toISOString();

  if (sorted.length < 3) {
    const conf = computeConfidenceLevel({ observations: sorted.length, spanDays: 0 });
    return {
      available: false,
      latestWeightKg: sorted[sorted.length - 1]?.weightKg ?? null,
      targetWeightKg: params.targetWeightKg,
      slopeKgPerWeek: null,
      rSquared: null,
      residualStdKg: null,
      historical: sorted,
      projections: { d7: [], d30: [], d90: [] },
      horizonSummary: { "7d": null, "30d": null, "90d": null },
      meta: {
        predictionType: "weight",
        dataPeriodDays: sorted.length >= 2 ? daysBetween(sorted[0].dateKey, sorted[sorted.length - 1].dateKey) : 0,
        observationCount: sorted.length,
        method: "Capped ordinary least squares linear trend",
        horizonDays: 30,
        confidence: conf.level,
        confidenceReason: conf.reason,
        limitations: [
          "At least 3 logged weigh-ins are required before FitOS projects a weight trend.",
          "Short-term fluctuations reflect hydration, glycogen, and meal timing — not fat alone.",
        ],
        generatedAt: nowIso,
      },
    };
  }

  const origin = sorted[0].dateKey;
  const xs = sorted.map((p) => daysBetween(origin, p.dateKey));
  const ys = sorted.map((p) => p.weightKg);
  const n = sorted.length;
  const spanDays = Math.max(1, xs[n - 1] - xs[0]);

  const meanX = xs.reduce((s, x) => s + x, 0) / n;
  const meanY = ys.reduce((s, y) => s + y, 0) / n;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }

  const rawSlopePerDay = den > 0 ? num / den : 0;
  // Cap slope conservatively at ±1.0 kg/week (~0.1429 kg/day) so short-term noise never explodes
  const maxSlopePerDay = 1.0 / 7;
  const slopePerDay = Math.max(-maxSlopePerDay, Math.min(maxSlopePerDay, rawSlopePerDay));
  const intercept = meanY - rawSlopePerDay * meanX;

  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < n; i++) {
    const pred = intercept + rawSlopePerDay * xs[i];
    ssRes += (ys[i] - pred) ** 2;
    ssTot += (ys[i] - meanY) ** 2;
  }

  const rSquared = ssTot > 0 ? round2(Math.max(0, 1 - ssRes / ssTot)) : 0;
  const residualStdKg = round2(Math.sqrt(ssRes / Math.max(1, n - 2)));
  const variabilityRatio = meanY > 0 ? residualStdKg / meanY : 0;
  const latestWeightKg = ys[n - 1];
  const latestDateKey = sorted[n - 1].dateKey;
  const baseDateKey = latestDateKey >= params.referenceDateKey ? latestDateKey : params.referenceDateKey;

  const buildSeries = (horizon: ForecastHorizonDays): WeightProjectionPoint[] => {
    const step = horizon === 7 ? 1 : horizon === 30 ? 5 : 15;
    const points: WeightProjectionPoint[] = [];
    for (let day = step; day <= horizon; day += step) {
      const dk = shiftLocalDateKey(baseDateKey, day);
      const projected = round1(Math.max(30, latestWeightKg + slopePerDay * day));
      // Band widens conservatively with square root of horizon days even on low-residual lines
      const baseStd = Math.max(0.35, residualStdKg);
      const margin = round1(baseStd * 1.15 * Math.sqrt(1 + day / 14));
      points.push({
        dateKey: dk,
        label: formatAxisLabel(dk),
        projectedKg: projected,
        lowKg: round1(Math.max(30, projected - margin)),
        highKg: round1(projected + margin),
      });
    }
    return points;
  };

  const d7 = buildSeries(7);
  const d30 = buildSeries(30);
  const d90 = buildSeries(90);

  const summarize = (pts: WeightProjectionPoint[]) => {
    const last = pts[pts.length - 1];
    return last
      ? { estimatedKg: last.projectedKg, lowKg: last.lowKg, highKg: last.highKg }
      : null;
  };

  const conf = computeConfidenceLevel({
    observations: n,
    spanDays,
    variabilityRatio,
    horizonDays: 30,
  });

  return {
    available: true,
    latestWeightKg,
    targetWeightKg: params.targetWeightKg,
    slopeKgPerWeek: round2(slopePerDay * 7),
    rSquared,
    residualStdKg,
    historical: sorted,
    projections: { d7, d30, d90 },
    horizonSummary: {
      "7d": summarize(d7),
      "30d": summarize(d30),
      "90d": summarize(d90),
    },
    meta: {
      predictionType: "weight",
      dataPeriodDays: spanDays,
      observationCount: n,
      method: "Capped OLS linear trend (±1.0 kg/wk cap) with residual uncertainty band",
      horizonDays: 30,
      confidence: conf.level,
      confidenceReason: conf.reason,
      limitations: [
        "Assumes recent average trend continues; real body weight fluctuates daily with water and food intake.",
        "Scale weight alone does not separate fat mass from lean tissue.",
        "Not a guaranteed outcome or medical recommendation.",
      ],
      generatedAt: nowIso,
    },
  };
}
