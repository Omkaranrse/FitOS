import { shiftLocalDateKey } from "../../features/nutrition/services/nutrition-calculator";
import { analyzeActivity } from "./activity-intelligence";
import { analyzeDailyHydration } from "./hydration-intelligence";
import { prioritizeInsights, selectNextBestActions } from "./insight-prioritizer";
import { analyzeDailyNutrition } from "./nutrition-intelligence";
import { analyzeSleep } from "./sleep-intelligence";
import { analyzeWeight } from "./weight-intelligence";
import type {
  DailyIntelligenceSummary,
  IntelligenceDataSnapshot,
} from "./types";

export function generateDailyIntelligenceSummary(
  snapshot: IntelligenceDataSnapshot
): DailyIntelligenceSummary {
  const { dateKey, profile, meals, hydrations, weights, workouts, sleeps } = snapshot;
  const windowStartKey = shiftLocalDateKey(dateKey, -6);

  const nutrition = analyzeDailyNutrition({ dateKey, meals, profile, windowStartKey });
  const hydration = analyzeDailyHydration({ dateKey, hydrations, profile, windowStartKey });
  const weight = analyzeWeight({ dateKey, weights, profile, windowStartKey });
  const activity = analyzeActivity({ dateKey, workouts, windowStartKey });
  const sleep = analyzeSleep({ dateKey, sleeps, profile, windowStartKey });

  const allCandidates = [
    ...nutrition.insights,
    ...hydration.insights,
    ...weight.insights,
    ...activity.insights,
    ...sleep.insights,
  ];

  const topInsights = prioritizeInsights(allCandidates, 6);
  const nextBestActions = selectNextBestActions(allCandidates, 3);

  const wins: string[] = [];
  if (nutrition.available && nutrition.proteinPct !== null && nutrition.proteinPct >= 80) {
    wins.push(
      `Protein is at ${nutrition.proteinPct}% of target (${nutrition.proteinGrams} g / ${nutrition.proteinTarget} g).`
    );
  }
  if (hydration.available && hydration.completionPct !== null && hydration.completionPct >= 80) {
    wins.push(
      `Hydration is at ${hydration.completionPct}% of target (${hydration.waterMlToday} ml / ${hydration.targetMl} ml).`
    );
  }
  if (activity.workoutsLast7Days >= 3) {
    wins.push(
      `Logged ${activity.workoutsLast7Days} workouts (${activity.minutesLast7Days} min) over the last 7 days.`
    );
  }
  if (
    sleep.available &&
    sleep.avgDurationLast7Days !== null &&
    sleep.targetHours !== null &&
    sleep.avgDurationLast7Days >= sleep.targetHours - 0.5
  ) {
    wins.push(
      `Average sleep duration is ${sleep.avgDurationLast7Days} h across ${sleep.daysLoggedLast7} logged night${sleep.daysLoggedLast7 === 1 ? "" : "s"}.`
    );
  }
  if (nutrition.loggedDaysInWindow >= 5) {
    wins.push(`Logged nutrition on ${nutrition.loggedDaysInWindow} of the past 7 days.`);
  }

  const areasToImprove: string[] = allCandidates
    .filter((c) => c.priority === "high" || c.priority === "medium")
    .slice(0, 4)
    .map((c) => c.title);

  const dataGaps: string[] = [];
  if (!profile) dataGaps.push("Complete onboarding to calculate personalized targets.");
  if (!nutrition.available) dataGaps.push("No meals logged today.");
  if (!hydration.available) dataGaps.push("No water intake logged today.");
  if (!weight.available) dataGaps.push("No weight measurements recorded.");
  if (!activity.available) dataGaps.push("No workouts logged in the last 7 days.");
  if (!sleep.available) dataGaps.push("No sleep records logged in the last 7 days.");
  dataGaps.push("Daily step logs are not yet connected to cloud tracking.");

  return {
    dateKey,
    generatedAt: new Date().toISOString(),
    dataAvailability: {
      profile: Boolean(profile),
      nutrition: nutrition.available,
      hydration: hydration.available,
      weight: weight.available,
      activity: activity.available,
      sleep: sleep.available,
      steps: false,
    },
    nutrition,
    hydration,
    weight,
    activity,
    sleep,
    wins,
    areasToImprove,
    topInsights,
    nextBestActions,
    dataGaps,
  };
}
