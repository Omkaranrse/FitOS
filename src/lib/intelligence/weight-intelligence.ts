import { round1 } from "./insight-safety";
import type {
  HealthInsightCandidate,
  IntelligenceProfileInput,
  IntelligenceWeightInput,
  WeightAnalysis,
} from "./types";

export function analyzeWeight(params: {
  dateKey: string;
  weights: IntelligenceWeightInput[];
  profile: IntelligenceProfileInput | null;
  windowStartKey: string;
}): WeightAnalysis {
  const { dateKey, weights, profile, windowStartKey } = params;
  const sorted = [...weights].sort((a, b) => b.localDateKey.localeCompare(a.localDateKey));
  const targetWeightKg = profile?.targetWeightKg ?? null;
  const insights: HealthInsightCandidate[] = [];

  if (sorted.length === 0) {
    insights.push({
      id: `weight-missing-${dateKey}`,
      category: "weight",
      title: "Weight trend needs more data",
      factualSummary:
        "No weight measurements have been logged yet. Log periodic weigh-ins to view objective trends.",
      priority: "low",
      evidence: ["0 weight logs recorded"],
      recommendedAction: "Record a baseline weight measurement when convenient.",
      destination: "/body",
    });

    return {
      available: false,
      latestWeightKg: null,
      latestDateKey: null,
      previousWeightKg: null,
      previousDateKey: null,
      deltaKg: null,
      weeklyDeltaKg: null,
      targetWeightKg,
      remainingToTargetKg: null,
      entriesCount: 0,
      sufficientForTrend: false,
      insights,
    };
  }

  const latest = sorted[0];
  const previous = sorted[1] ?? null;
  const deltaKg = previous ? round1(latest.weightKg - previous.weightKg) : null;

  const windowWeights = sorted.filter(
    (w) => w.localDateKey >= windowStartKey && w.localDateKey <= dateKey
  );
  const weeklyDeltaKg =
    windowWeights.length >= 2
      ? round1(windowWeights[0].weightKg - windowWeights[windowWeights.length - 1].weightKg)
      : null;

  const remainingToTargetKg =
    targetWeightKg !== null ? round1(latest.weightKg - targetWeightKg) : null;
  const sufficientForTrend = sorted.length >= 3;

  if (!sufficientForTrend) {
    insights.push({
      id: `weight-insufficient-${dateKey}`,
      category: "weight",
      title: "More weigh-ins needed for a reliable trend",
      factualSummary: `Latest recorded weight is ${latest.weightKg} kg (${latest.localDateKey}). With ${sorted.length} log${sorted.length === 1 ? "" : "s"}, it is too early to interpret a trend.`,
      actualValue: latest.weightKg,
      targetValue: targetWeightKg ?? undefined,
      unit: "kg",
      priority: "low",
      evidence: [`${sorted.length} total weight log${sorted.length === 1 ? "" : "s"}`],
      recommendedAction: "Continue logging 2–3 weigh-ins per week under similar conditions.",
      destination: "/body",
    });
  } else if (weeklyDeltaKg !== null) {
    const absDelta = Math.abs(weeklyDeltaKg);
    const direction =
      weeklyDeltaKg > 0 ? "up" : weeklyDeltaKg < 0 ? "down" : "steady";
    insights.push({
      id: `weight-trend-${dateKey}`,
      category: "weight",
      title:
        direction === "steady"
          ? "Weekly weight trend is steady"
          : `Weekly weight trend is ${direction} ${absDelta} kg`,
      factualSummary: `Across ${windowWeights.length} logged measurements this week, weight moved from ${windowWeights[windowWeights.length - 1].weightKg} kg to ${windowWeights[0].weightKg} kg. Scale weight reflects water, food, and tissue combined — not fat alone.`,
      actualValue: latest.weightKg,
      targetValue: targetWeightKg ?? undefined,
      unit: "kg",
      priority: absDelta >= 1.5 ? "medium" : "low",
      evidence: [
        `Latest: ${latest.weightKg} kg on ${latest.localDateKey}`,
        `7-day change: ${weeklyDeltaKg >= 0 ? "+" : ""}${weeklyDeltaKg} kg`,
      ],
      recommendedAction: "Focus on multi-week averages rather than day-to-day fluctuations.",
      destination: "/body",
    });
  }

  return {
    available: true,
    latestWeightKg: latest.weightKg,
    latestDateKey: latest.localDateKey,
    previousWeightKg: previous?.weightKg ?? null,
    previousDateKey: previous?.localDateKey ?? null,
    deltaKg,
    weeklyDeltaKg,
    targetWeightKg,
    remainingToTargetKg,
    entriesCount: sorted.length,
    sufficientForTrend,
    insights,
  };
}
