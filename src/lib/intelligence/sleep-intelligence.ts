import { round1, roundInt } from "./insight-safety";
import type {
  HealthInsightCandidate,
  IntelligenceProfileInput,
  IntelligenceSleepInput,
  SleepAnalysis,
} from "./types";

export function analyzeSleep(params: {
  dateKey: string;
  sleeps: IntelligenceSleepInput[];
  profile: IntelligenceProfileInput | null;
  windowStartKey: string;
}): SleepAnalysis {
  const { dateKey, sleeps, profile, windowStartKey } = params;
  const targetHours = profile?.sleepHours ?? null;

  const sorted = [...sleeps]
    .filter((s) => s.localDateKey >= windowStartKey && s.localDateKey <= dateKey)
    .sort((a, b) => b.localDateKey.localeCompare(a.localDateKey));

  const insights: HealthInsightCandidate[] = [];

  if (sorted.length === 0) {
    insights.push({
      id: `sleep-unavailable-${dateKey}`,
      category: "sleep",
      title: "Sleep data unavailable",
      factualSummary:
        "No sleep records are logged for the last 7 days. FitOS does not infer sleep duration or quality without logs.",
      targetValue: targetHours ?? undefined,
      unit: "h",
      priority: "low",
      evidence: ["0 sleep logs in the last 7 days"],
      recommendedAction: "Log your bedtime and wake time to surface sleep duration trends.",
      destination: "/sleep",
    });

    return {
      available: false,
      latestDurationHours: null,
      latestScore: null,
      latestDateKey: null,
      targetHours,
      avgDurationLast7Days: null,
      avgScoreLast7Days: null,
      daysLoggedLast7: 0,
      insights,
    };
  }

  const latest = sorted[0];
  const avgDurationLast7Days = round1(
    sorted.reduce((sum, s) => sum + s.durationHours, 0) / sorted.length
  );
  const scored = sorted.filter((s): s is IntelligenceSleepInput & { score: number } => s.score !== null);
  const avgScoreLast7Days =
    scored.length > 0
      ? roundInt(scored.reduce((sum, s) => sum + s.score, 0) / scored.length)
      : null;

  if (targetHours !== null && avgDurationLast7Days < targetHours - 0.75) {
    insights.push({
      id: `sleep-short-${dateKey}`,
      category: "sleep",
      title: "Average sleep duration below target",
      factualSummary: `Over ${sorted.length} logged night${sorted.length === 1 ? "" : "s"}, your average sleep duration is ${avgDurationLast7Days} h against a ${targetHours} h target.`,
      actualValue: avgDurationLast7Days,
      targetValue: targetHours,
      unit: "h",
      priority: "medium",
      evidence: [
        `Latest logged sleep: ${latest.durationHours} h (${latest.localDateKey})`,
        `7-day average: ${avgDurationLast7Days} h`,
      ],
      recommendedAction: "Aim for a consistent wind-down routine earlier in the evening.",
      destination: "/sleep",
    });
  } else if (targetHours !== null && avgDurationLast7Days >= targetHours - 0.5) {
    insights.push({
      id: `sleep-win-${dateKey}`,
      category: "sleep",
      title: "Sleep duration close to target",
      factualSummary: `Over ${sorted.length} logged night${sorted.length === 1 ? "" : "s"}, you averaged ${avgDurationLast7Days} h compared with your ${targetHours} h target.`,
      actualValue: avgDurationLast7Days,
      targetValue: targetHours,
      unit: "h",
      priority: "low",
      evidence: [`${sorted.length} nights logged in the last 7 days`],
      recommendedAction: "Keep your bedtime schedule consistent across weekdays and weekends.",
      destination: "/sleep",
    });
  }

  return {
    available: true,
    latestDurationHours: latest.durationHours,
    latestScore: latest.score,
    latestDateKey: latest.localDateKey,
    targetHours,
    avgDurationLast7Days,
    avgScoreLast7Days,
    daysLoggedLast7: sorted.length,
    insights,
  };
}
