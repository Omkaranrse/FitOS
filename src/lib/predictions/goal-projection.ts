import type { GoalRecord } from "../coaching/types";
import type { GoalProjectionItem, WeightForecast } from "./types";

export function computeGoalProjections(params: {
  goals: GoalRecord[];
  weightForecast: WeightForecast;
  avgProteinGrams: number | null;
  avgWaterMl: number | null;
  workoutsLast7Days: number;
}): GoalProjectionItem[] {
  const { goals, weightForecast, avgProteinGrams, avgWaterMl, workoutsLast7Days } = params;

  return goals
    .filter((g) => g.status === "active")
    .map((goal) => {
      if (goal.category === "weight" && goal.targetValue !== null) {
        const current = weightForecast.latestWeightKg;
        const proj30 = weightForecast.horizonSummary["30d"];
        return {
          goalId: goal.id,
          title: goal.title,
          category: goal.category,
          supported: weightForecast.available,
          currentValue: current,
          targetValue: goal.targetValue,
          unit: goal.unit ?? "kg",
          progressPct: null,
          trajectoryLabel:
            proj30 !== null
              ? `30d estimate: ${proj30.lowKg}–${proj30.highKg} kg`
              : "Insufficient weigh-ins for trajectory",
          confidence: weightForecast.meta.confidence,
          limitation: "Weight fluctuates daily; projection is not guaranteed.",
        };
      }

      if (goal.category === "protein" && goal.targetValue !== null) {
        const pct =
          avgProteinGrams !== null
            ? Math.min(100, Math.round((avgProteinGrams / goal.targetValue) * 100))
            : null;
        return {
          goalId: goal.id,
          title: goal.title,
          category: goal.category,
          supported: avgProteinGrams !== null,
          currentValue: avgProteinGrams,
          targetValue: goal.targetValue,
          unit: goal.unit ?? "g",
          progressPct: pct,
          trajectoryLabel:
            pct !== null ? `${pct}% of target (logged-day avg)` : "No protein logs yet",
          confidence: avgProteinGrams !== null ? "moderate" : "insufficient_data",
          limitation: "Based only on days with logged meals.",
        };
      }

      if (goal.category === "hydration" && goal.targetValue !== null) {
        const pct =
          avgWaterMl !== null
            ? Math.min(100, Math.round((avgWaterMl / goal.targetValue) * 100))
            : null;
        return {
          goalId: goal.id,
          title: goal.title,
          category: goal.category,
          supported: avgWaterMl !== null,
          currentValue: avgWaterMl,
          targetValue: goal.targetValue,
          unit: goal.unit ?? "ml",
          progressPct: pct,
          trajectoryLabel:
            pct !== null ? `${pct}% of target (logged-day avg)` : "No water logs yet",
          confidence: avgWaterMl !== null ? "moderate" : "insufficient_data",
          limitation: "Unlogged days are excluded from the average.",
        };
      }

      if (goal.category === "workout" && goal.targetValue !== null && goal.frequency === "weekly") {
        const pct = Math.min(100, Math.round((workoutsLast7Days / goal.targetValue) * 100));
        return {
          goalId: goal.id,
          title: goal.title,
          category: goal.category,
          supported: true,
          currentValue: workoutsLast7Days,
          targetValue: goal.targetValue,
          unit: goal.unit ?? "workouts",
          progressPct: pct,
          trajectoryLabel: `${workoutsLast7Days} of ${goal.targetValue} completed (7d)`,
          confidence: "moderate",
          limitation: "Assumes recent weekly frequency reflects your schedule.",
        };
      }

      return {
        goalId: goal.id,
        title: goal.title,
        category: goal.category,
        supported: false,
        currentValue: goal.currentValue,
        targetValue: goal.targetValue,
        unit: goal.unit,
        progressPct: null,
        trajectoryLabel: "Qualitative progress tracking (no forecast)",
        confidence: "insufficient_data",
        limitation: "Not all wellness goals support numerical forecasting.",
      };
    });
}
