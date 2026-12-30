import { shiftLocalDateKey } from "../../features/nutrition/services/nutrition-calculator";
import { roundInt } from "../intelligence/insight-safety";
import { calculateHabitMetrics } from "./habit-calculator";
import type {
  GoalRecord,
  HabitCheckInRecord,
  HabitRecord,
  WeeklyCoachingReview,
} from "./types";

export function buildWeeklyCoachingReview(params: {
  weekEndKey: string;
  goals: GoalRecord[];
  habits: HabitRecord[];
  checkIns: HabitCheckInRecord[];
}): WeeklyCoachingReview {
  const { weekEndKey, goals, habits, checkIns } = params;
  const weekStartKey = shiftLocalDateKey(weekEndKey, -6);
  const previousWeekEndKey = shiftLocalDateKey(weekStartKey, -1);

  const activeHabits = habits.filter((h) => h.status === "active");
  const currentMetrics = activeHabits.map((habit) =>
    calculateHabitMetrics({ habit, checkIns, dateKey: weekEndKey })
  );
  const prevMetrics = activeHabits.map((habit) =>
    calculateHabitMetrics({ habit, checkIns, dateKey: previousWeekEndKey })
  );

  const totalCompletedCheckIns = currentMetrics.reduce((s, m) => s + m.completedDaysLast7, 0);
  const totalScheduledDays = currentMetrics.reduce((s, m) => s + m.scheduledDaysLast7, 0);
  const totalNotRecordedDays = currentMetrics.reduce((s, m) => s + m.notRecordedDaysLast7, 0);

  const scoredCurrent = currentMetrics.filter((m) => m.adherencePct !== null);
  const overallAdherencePct =
    scoredCurrent.length > 0
      ? roundInt(
          scoredCurrent.reduce((s, m) => s + (m.adherencePct ?? 0), 0) / scoredCurrent.length
        )
      : null;

  const scoredPrev = prevMetrics.filter((m) => m.adherencePct !== null);
  const previousWeekAdherencePct =
    scoredPrev.length > 0
      ? roundInt(
          scoredPrev.reduce((s, m) => s + (m.adherencePct ?? 0), 0) / scoredPrev.length
        )
      : null;

  const adherenceDeltaPct =
    overallAdherencePct !== null && previousWeekAdherencePct !== null
      ? overallAdherencePct - previousWeekAdherencePct
      : null;

  const sortedByAdherence = [...scoredCurrent].sort(
    (a, b) => (b.adherencePct ?? 0) - (a.adherencePct ?? 0)
  );
  const top = sortedByAdherence[0];
  const low =
    sortedByAdherence.length > 0
      ? sortedByAdherence[sortedByAdherence.length - 1]
      : undefined;

  const mostConsistentHabit =
    top && top.adherencePct !== null
      ? { title: top.title, adherencePct: top.adherencePct }
      : null;

  const habitNeedingAttention =
    low && low.adherencePct !== null && low.adherencePct < 70
      ? {
          title: low.title,
          adherencePct: low.adherencePct,
          missedDays: low.missedDaysLast7,
        }
      : null;

  const goalsActive = goals.filter((g) => g.status === "active").length;
  const goalsCompleted = goals.filter((g) => g.status === "completed").length;

  let summaryText: string;
  if (activeHabits.length === 0) {
    summaryText =
      "No active habits yet. Pick one small daily habit to start building consistency next week.";
  } else if (overallAdherencePct === null) {
    summaryText = `You have ${activeHabits.length} active habit${activeHabits.length === 1 ? "" : "s"}, with no recorded check-ins yet this week. Unrecorded days are not counted as misses.`;
  } else {
    const deltaSentence =
      adherenceDeltaPct === null
        ? "Keep logging next week to unlock week-over-week comparisons."
        : adherenceDeltaPct > 0
        ? `Consistency improved by ${adherenceDeltaPct}% compared with last week.`
        : adherenceDeltaPct < 0
        ? `Consistency dipped by ${Math.abs(adherenceDeltaPct)}% compared with last week — consider simplifying your hardest habit.`
        : "Your consistency held steady compared with last week.";
    summaryText = `You completed ${totalCompletedCheckIns} of ${totalScheduledDays} scheduled habit days (${overallAdherencePct}% adherence across recorded habits). ${deltaSentence}`;
  }

  const nextWeekFocus: string[] = [];
  if (habitNeedingAttention) {
    nextWeekFocus.push(
      `Make "${habitNeedingAttention.title}" smaller or adjust its schedule so it feels easy to hit.`
    );
  }
  if (mostConsistentHabit && mostConsistentHabit.adherencePct >= 80) {
    nextWeekFocus.push(
      `Protect your "${mostConsistentHabit.title}" momentum (${mostConsistentHabit.adherencePct}% this week).`
    );
  }
  if (totalNotRecordedDays > 0) {
    nextWeekFocus.push(
      "Log a quick evening check-in so unrecorded days stay accurate."
    );
  }
  if (nextWeekFocus.length === 0) {
    nextWeekFocus.push("Keep your current targets steady for another week.");
  }

  return {
    weekStartKey,
    weekEndKey,
    goalsActive,
    goalsCompleted,
    habitsEvaluated: activeHabits.length,
    overallAdherencePct,
    previousWeekAdherencePct,
    adherenceDeltaPct,
    mostConsistentHabit,
    habitNeedingAttention: habitNeedingAttention
      ? {
          title: habitNeedingAttention.title,
          adherencePct: habitNeedingAttention.adherencePct,
          missedDays: habitNeedingAttention.missedDays,
        }
      : null,
    totalCompletedCheckIns,
    totalScheduledDays,
    totalNotRecordedDays,
    summaryText,
    nextWeekFocus: nextWeekFocus.slice(0, 3),
    aiSource: "deterministic-fallback",
  };
}
