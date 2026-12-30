import type {
  ActivityAnalysis,
  HealthInsightCandidate,
  IntelligenceWorkoutInput,
} from "./types";

export function analyzeActivity(params: {
  dateKey: string;
  workouts: IntelligenceWorkoutInput[];
  windowStartKey: string;
}): ActivityAnalysis {
  const { dateKey, workouts, windowStartKey } = params;
  const todays = workouts.filter((w) => w.localDateKey === dateKey);
  const last7 = workouts.filter(
    (w) => w.localDateKey >= windowStartKey && w.localDateKey <= dateKey
  );

  const typesBreakdown: Record<string, number> = {};
  const activeDaysSet = new Set<string>();
  let minutesLast7Days = 0;
  let caloriesBurnedLast7Days = 0;

  for (const w of last7) {
    activeDaysSet.add(w.localDateKey);
    minutesLast7Days += w.durationMin;
    caloriesBurnedLast7Days += w.caloriesBurned;
    typesBreakdown[w.type] = (typesBreakdown[w.type] ?? 0) + 1;
  }

  const minutesToday = todays.reduce((sum, w) => sum + w.durationMin, 0);
  const insights: HealthInsightCandidate[] = [];

  if (last7.length === 0) {
    insights.push({
      id: `activity-gap-${dateKey}`,
      category: "activity",
      title: "No workouts logged in the last 7 days",
      factualSummary:
        "No workout records were found for the past 7 days. Daily step logs are not stored in cloud tracking yet.",
      priority: "medium",
      evidence: ["0 workout logs in the last 7 days", "Step logs unavailable"],
      recommendedAction: "Log a short walk, mobility session, or strength workout when ready.",
      destination: "/activity",
    });
  } else if (last7.length >= 3) {
    insights.push({
      id: `activity-win-${dateKey}`,
      category: "activity",
      title: "Consistent workout rhythm",
      factualSummary: `You logged ${last7.length} workouts totaling ${minutesLast7Days} minutes across ${activeDaysSet.size} active day${activeDaysSet.size === 1 ? "" : "s"} in the last 7 days.`,
      actualValue: last7.length,
      unit: "workouts",
      priority: "low",
      evidence: [
        `${last7.length} sessions recorded`,
        `${minutesLast7Days} total active minutes`,
      ],
      recommendedAction: "Keep balancing active sessions with recovery days.",
      destination: "/activity",
    });
  } else {
    insights.push({
      id: `activity-opportunity-${dateKey}`,
      category: "activity",
      title: "Room to build workout consistency",
      factualSummary: `You logged ${last7.length} workout${last7.length === 1 ? "" : "s"} (${minutesLast7Days} minutes) in the past 7 days.`,
      actualValue: last7.length,
      unit: "workouts",
      priority: "low",
      evidence: [`${last7.length} sessions logged in 7 days`],
      recommendedAction: "Schedule one manageable session to build momentum this week.",
      destination: "/activity",
    });
  }

  return {
    available: last7.length > 0,
    workoutsToday: todays.length,
    minutesToday,
    workoutsLast7Days: last7.length,
    minutesLast7Days,
    caloriesBurnedLast7Days,
    activeDaysLast7: activeDaysSet.size,
    typesBreakdown,
    stepsAvailable: false,
    insights,
  };
}
