import type { HabitMetrics } from "../coaching/types";
import { computeConfidenceLevel } from "./confidence-calculator";
import type { HabitForecast, HabitForecastItem } from "./types";

export function computeHabitForecast(habitMetrics: HabitMetrics[]): HabitForecast {
  const nowIso = new Date().toISOString();
  const scored = habitMetrics.filter((m) => m.adherencePct !== null);
  const avgAdherencePct =
    scored.length > 0
      ? Math.round(
          scored.reduce((s, m) => s + (m.adherencePct ?? 0), 0) / scored.length
        )
      : null;

  const items: HabitForecastItem[] = habitMetrics.map((m) => {
    let trajectoryNote =
      "Not enough check-ins recorded yet to project consistency.";
    if (m.adherencePct !== null) {
      if (m.adherencePct >= 80) {
        trajectoryNote =
          "Maintaining a similar pace could keep you solidly on track next week.";
      } else if (m.adherencePct >= 50) {
        trajectoryNote =
          "Moderate consistency — one extra check-in per week could lift adherence noticeably.";
      } else {
        trajectoryNote =
          "Consider simplifying this habit or reducing weekly frequency before scaling up.";
      }
    }
    return {
      habitId: m.habitId,
      title: m.title,
      category: m.category,
      adherencePct: m.adherencePct,
      currentStreak: m.currentStreak,
      completedDaysLast7: m.completedDaysLast7,
      scheduledDaysLast7: m.scheduledDaysLast7,
      trajectoryNote,
    };
  });

  const conf = computeConfidenceLevel({
    observations: scored.length > 0 ? scored.reduce((s, m) => s + m.completedDaysLast7 + m.missedDaysLast7, 0) : 0,
    spanDays: 7,
    variabilityRatio: 0.03,
  });

  const summaryText =
    habitMetrics.length === 0
      ? "No active habits yet. Add a small daily habit to unlock consistency forecasts."
      : avgAdherencePct === null
      ? "Active habits have no recorded check-ins yet. Unrecorded days are never counted as misses."
      : `Current average adherence across recorded habits is ${avgAdherencePct}%.`;

  return {
    available: scored.length > 0,
    activeHabitsCount: habitMetrics.length,
    avgAdherencePct,
    items,
    summaryText,
    meta: {
      predictionType: "habits",
      dataPeriodDays: 7,
      observationCount: scored.length,
      method: "7-day scheduled adherence projection (unrecorded days excluded)",
      horizonDays: 7,
      confidence: conf.level,
      confidenceReason: conf.reason,
      limitations: [
        "Does not predict exact future completion dates.",
        "Respects scheduled rest days and skipped days.",
      ],
      generatedAt: nowIso,
    },
  };
}
