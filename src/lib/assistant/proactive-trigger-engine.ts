import type { PersonalizedHealthContext } from "../personalization/types";
import type { ProactiveTrigger } from "./types";

function endOfNextDayIso(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 2, 0, 0, 0)).toISOString();
}

/**
 * Pure deterministic proactive trigger engine.
 * Never fabricates missing values, never treats unlogged days as zero,
 * and caps triggers to high-signal actionable situations.
 */
export function detectProactiveTriggers(
  context: PersonalizedHealthContext
): ProactiveTrigger[] {
  const { dateKey, intelligence, activeHabits, goals } = context;
  const expiresAtIso = endOfNextDayIso(dateKey);
  const triggers: ProactiveTrigger[] = [];

  // 1. Nutrition protein gap (only when meals are actually logged today)
  if (
    intelligence.nutrition.available &&
    intelligence.nutrition.proteinPct !== null &&
    intelligence.nutrition.proteinPct < 75 &&
    intelligence.nutrition.proteinRemainingGrams !== null
  ) {
    triggers.push({
      key: `trigger-protein-${dateKey}`,
      category: "nutrition",
      title: "Protein gap remaining today",
      explanation: `You have logged ${intelligence.nutrition.proteinGrams} g of protein (${intelligence.nutrition.proteinPct}% of your ${intelligence.nutrition.proteinTarget} g target). Roughly ${intelligence.nutrition.proteinRemainingGrams} g remain.`,
      evidence: [
        `${intelligence.nutrition.mealsLogged} meal log(s) today`,
        `Remaining: ${intelligence.nutrition.proteinRemainingGrams} g`,
      ],
      priority: intelligence.nutrition.proteinPct < 50 ? "high" : "medium",
      confidence: "higher",
      suggestedAction: "Open dietary-safe high-protein suggestions in Daily Plan.",
      destination: "/daily-plan",
      expiresAtIso,
    });
  }

  // 2. Hydration trigger + safe approval action proposal
  if (
    intelligence.hydration.targetMl !== null &&
    (!intelligence.hydration.available ||
      (intelligence.hydration.completionPct !== null &&
        intelligence.hydration.completionPct < 60))
  ) {
    const behindMsg = intelligence.hydration.available
      ? `You have logged ${intelligence.hydration.waterMlToday} ml / ${intelligence.hydration.targetMl} ml (${intelligence.hydration.completionPct}%).`
      : "No water intake is logged yet today. Unlogged water does not indicate dehydration.";

    triggers.push({
      key: `trigger-hydration-${dateKey}`,
      category: "hydration",
      title: intelligence.hydration.available
        ? "Hydration progress behind target"
        : "No water logged yet today",
      explanation: behindMsg,
      evidence: [`${intelligence.hydration.entriesToday} water entries recorded on ${dateKey}`],
      priority: "medium",
      confidence: "moderate",
      suggestedAction: "Approve a quick +250 ml water log or open Water tracking.",
      destination: "/water",
      expiresAtIso,
      proposedAction: {
        actionKey: `action-water-250-${dateKey}`,
        actionType: "log_water",
        title: "Log +250 ml glass of water",
        reason: behindMsg,
        expectedChange: "Adds one 250 ml HydrationLog entry for today upon your approval.",
        payload: {
          amountMl: 250,
          label: "Assistant Quick Glass",
          dateKey,
        },
      },
    });
  }

  // 3. Scheduled habit streak protection (only for scheduled unrecorded habits)
  const atRiskHabit = activeHabits.find(
    (h) =>
      h.isScheduledToday &&
      h.todayStatus === "not_recorded" &&
      h.currentStreak >= 2
  );
  if (atRiskHabit) {
    triggers.push({
      key: `trigger-habit-streak-${atRiskHabit.habitId}-${dateKey}`,
      category: "habits",
      title: `Protect your ${atRiskHabit.currentStreak}-day streak`,
      explanation: `"${atRiskHabit.title}" is scheduled today and has not been recorded yet.`,
      evidence: [`Current streak: ${atRiskHabit.currentStreak} days`],
      priority: "high",
      confidence: "higher",
      suggestedAction: "Mark it done once completed or skip intentionally.",
      destination: "/habits",
      expiresAtIso,
      proposedAction: {
        actionKey: `action-habit-done-${atRiskHabit.habitId}-${dateKey}`,
        actionType: "complete_habit_checkin",
        title: `Mark "${atRiskHabit.title}" done`,
        reason: `Keep your ${atRiskHabit.currentStreak}-day streak going once you finish it.`,
        expectedChange: "Records a completed HabitCheckIn for today upon your confirmation.",
        payload: {
          habitId: atRiskHabit.habitId,
          dateKey,
          status: "completed",
        },
      },
    });
  }

  // 4. Missing sleep log (never assumes poor sleep)
  if (!intelligence.sleep.available) {
    triggers.push({
      key: `trigger-sleep-missing-${dateKey}`,
      category: "recovery",
      title: "Sleep records unavailable",
      explanation:
        "No sleep logs are recorded for the last 7 days. FitOS does not guess sleep duration or quality.",
      evidence: ["0 sleep logs in the last 7 days"],
      priority: "low",
      confidence: "higher",
      suggestedAction: "Log your recent bedtime and wake time to unlock trends.",
      destination: "/sleep",
      expiresAtIso,
    });
  }

  // 5. Goal approaching target date
  const upcomingGoal = goals.find((g) => {
    if (g.status !== "active" || !g.targetDateKey) return false;
    const diffDays =
      (Date.parse(`${g.targetDateKey}T00:00:00Z`) -
        Date.parse(`${dateKey}T00:00:00Z`)) /
      86_400_000;
    return diffDays >= 0 && diffDays <= 7;
  });
  if (upcomingGoal) {
    triggers.push({
      key: `trigger-goal-due-${upcomingGoal.id}-${dateKey}`,
      category: "goals",
      title: `Goal target date approaching: ${upcomingGoal.title}`,
      explanation: `Target date is ${upcomingGoal.targetDateKey}. Review your progress or adjust the timeline if helpful.`,
      evidence: [`Goal status: ${upcomingGoal.status}`],
      priority: "medium",
      confidence: "higher",
      suggestedAction: "Review your goal details.",
      destination: "/goals",
      expiresAtIso,
    });
  }

  return triggers.slice(0, 5);
}
