import { computeConfidenceLevel } from "./confidence-calculator";
import type { HydrationTrendForecast } from "./types";

export interface DailyHydrationEntry {
  dateKey: string;
  amountMl: number;
}

export function computeHydrationForecast(params: {
  dailyEntries: DailyHydrationEntry[];
  windowDays: number;
  targetMl: number | null;
  recent7dAvgMl: number | null;
  prev7dAvgMl: number | null;
}): HydrationTrendForecast {
  const { dailyEntries, windowDays, targetMl, recent7dAvgMl, prev7dAvgMl } = params;
  const nowIso = new Date().toISOString();
  const daysLogged = dailyEntries.length;
  const loggingConsistencyPct = Math.round((daysLogged / Math.max(1, windowDays)) * 100);

  if (daysLogged === 0) {
    return {
      available: false,
      daysLogged: 0,
      windowDays,
      avgDailyWaterMl: null,
      targetMl,
      targetHitRatePct: null,
      loggingConsistencyPct: 0,
      trendDeltaMl: null,
      patternSummary:
        "No hydration entries logged in this window. Missing logs do not indicate dehydration.",
      meta: {
        predictionType: "hydration",
        dataPeriodDays: windowDays,
        observationCount: 0,
        method: "Logged-day hydration mean (missing days excluded)",
        horizonDays: 30,
        confidence: "insufficient_data",
        confidenceReason: "No water logs found in the analysis period.",
        limitations: ["Missing logs are never treated as zero intake or dehydration."],
        generatedAt: nowIso,
      },
    };
  }

  const avgDailyWaterMl = Math.round(
    dailyEntries.reduce((s, d) => s + d.amountMl, 0) / daysLogged
  );
  const targetHitRatePct =
    targetMl && targetMl > 0
      ? Math.round(
          (dailyEntries.filter((d) => d.amountMl >= targetMl * 0.9).length / daysLogged) *
            100
        )
      : null;

  const trendDeltaMl =
    recent7dAvgMl !== null && prev7dAvgMl !== null
      ? Math.round(recent7dAvgMl - prev7dAvgMl)
      : null;

  const conf = computeConfidenceLevel({
    observations: daysLogged,
    spanDays: windowDays,
    variabilityRatio: daysLogged >= 6 ? 0.02 : 0.05,
  });

  const patternSummary =
    trendDeltaMl === null
      ? `Recorded water intake averaged ${avgDailyWaterMl} ml across ${daysLogged} logged day${daysLogged === 1 ? "" : "s"}.`
      : trendDeltaMl > 0
      ? `Your recorded water intake averaged ${trendDeltaMl} ml higher than the prior week.`
      : trendDeltaMl < 0
      ? `Your recorded water intake averaged ${Math.abs(trendDeltaMl)} ml lower than the prior week.`
      : `Your recorded water intake held steady compared with the prior week.`;

  return {
    available: true,
    daysLogged,
    windowDays,
    avgDailyWaterMl,
    targetMl,
    targetHitRatePct,
    loggingConsistencyPct,
    trendDeltaMl,
    patternSummary,
    meta: {
      predictionType: "hydration",
      dataPeriodDays: windowDays,
      observationCount: daysLogged,
      method: "Logged-day average & week-over-week delta",
      horizonDays: 30,
      confidence: conf.level,
      confidenceReason: conf.reason,
      limitations: [
        "Does not measure clinical hydration status or account for unlogged fluids.",
      ],
      generatedAt: nowIso,
    },
  };
}
