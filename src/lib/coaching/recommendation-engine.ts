import type { DailyIntelligenceSummary } from "../intelligence/types";
import type { HabitRecommendation, HabitRecord } from "./types";

/**
 * Generates up to 3 evidence-based habit suggestions from Milestone 8.2 intelligence.
 * Skips categories that already have an active matching habit to prevent overwhelm.
 */
export function generateHabitRecommendations(params: {
  summary: DailyIntelligenceSummary;
  existingHabits: HabitRecord[];
  foodPreference?: string;
}): HabitRecommendation[] {
  const { summary, existingHabits, foodPreference } = params;
  const activeTitles = existingHabits
    .filter((h) => h.status === "active")
    .map((h) => h.title.toLowerCase());
  const activeCategories = new Set(
    existingHabits.filter((h) => h.status === "active").map((h) => h.category)
  );

  const recs: HabitRecommendation[] = [];
  const hasSimilar = (keyword: string) =>
    activeTitles.some((t) => t.includes(keyword));

  // Protein consistency
  if (
    summary.nutrition.available &&
    summary.nutrition.proteinPct !== null &&
    summary.nutrition.proteinPct < 80 &&
    !hasSimilar("protein") &&
    !activeCategories.has("protein")
  ) {
    const foodExample =
      foodPreference === "vegan"
        ? "tofu, dal, or soya chunks"
        : foodPreference === "vegetarian"
        ? "paneer, curd, dal, or soya"
        : "a protein-rich staple";
    recs.push({
      candidateKey: `rec-protein-${summary.dateKey}`,
      category: "protein",
      title: "Include a protein anchor meal",
      description: `Add ${foodExample} to at least one main meal each day.`,
      frequency: "daily",
      schedule: null,
      targetValue: 1,
      unit: "meal",
      explanation: `Your logged protein is ${summary.nutrition.proteinGrams} g against a ${summary.nutrition.proteinTarget} g target (${summary.nutrition.proteinPct}%).`,
      evidence: [
        `Protein logged today: ${summary.nutrition.proteinGrams} g / ${summary.nutrition.proteinTarget} g`,
      ],
    });
  }

  // Hydration consistency
  if (
    (!summary.hydration.available ||
      (summary.hydration.completionPct !== null && summary.hydration.completionPct < 70)) &&
    !hasSimilar("water") &&
    !hasSimilar("hydrat") &&
    !activeCategories.has("hydration")
  ) {
    recs.push({
      candidateKey: `rec-hydration-${summary.dateKey}`,
      category: "hydration",
      title: "Log a morning & afternoon glass",
      description: "Record at least 2 water check-ins during your day.",
      frequency: "daily",
      schedule: null,
      targetValue: 2,
      unit: "glasses",
      explanation: summary.hydration.available
        ? `Today's logged hydration is ${summary.hydration.waterMlToday} ml / ${summary.hydration.targetMl} ml (${summary.hydration.completionPct}%).`
        : "No water intake is recorded yet today. Building a simple logging cue improves visibility.",
      evidence: [`${summary.hydration.daysLoggedLast7} of 7 days logged in the past week`],
    });
  }

  // Workout consistency
  if (
    summary.activity.workoutsLast7Days < 3 &&
    !hasSimilar("workout") &&
    !hasSimilar("walk") &&
    !activeCategories.has("workout")
  ) {
    recs.push({
      candidateKey: `rec-workout-${summary.dateKey}`,
      category: "workout",
      title: "3 short movement sessions per week",
      description: "A manageable 25–30 minute walk, mobility, or strength session.",
      frequency: "weekly_target",
      schedule: { weeklyTargetCount: 3 },
      targetValue: 3,
      unit: "sessions/wk",
      explanation: `You logged ${summary.activity.workoutsLast7Days} workout${summary.activity.workoutsLast7Days === 1 ? "" : "s"} in the past 7 days.`,
      evidence: [`${summary.activity.minutesLast7Days} total active minutes in the last 7 days`],
    });
  }

  // Sleep logging (never assumes poor sleep from missing data)
  if (
    !summary.sleep.available &&
    !hasSimilar("sleep") &&
    !activeCategories.has("sleep")
  ) {
    recs.push({
      candidateKey: `rec-sleep-${summary.dateKey}`,
      category: "sleep",
      title: "Log bedtime and wake time",
      description: "Record sleep duration on weeknights to unlock personal trends.",
      frequency: "weekdays",
      schedule: { daysOfWeek: [1, 2, 3, 4, 5] },
      targetValue: 1,
      unit: "log",
      explanation:
        "Sleep records are missing for the past 7 days. Tracking helps surface duration patterns without guessing.",
      evidence: ["0 sleep logs recorded in the last 7 days"],
    });
  }

  return recs.slice(0, 3);
}
