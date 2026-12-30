import { shiftLocalDateKey } from "../../features/nutrition/services/nutrition-calculator";
import { roundInt } from "../intelligence/insight-safety";
import type {
  CheckInStatus,
  HabitCheckInRecord,
  HabitMetrics,
  HabitRecord,
} from "./types";

function getUtcDayOfWeek(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return 0;
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isHabitScheduledOnDate(habit: HabitRecord, dateKey: string): boolean {
  if (dateKey < habit.startDateKey) return false;
  if (habit.frequency === "daily" || habit.frequency === "weekly_target") {
    return true;
  }
  const days = habit.schedule?.daysOfWeek;
  if (!days || days.length === 0) return true;
  return days.includes(getUtcDayOfWeek(dateKey));
}

export function resolveCheckInStatus(
  habit: HabitRecord,
  dateKey: string,
  checkIn?: HabitCheckInRecord
): CheckInStatus {
  if (checkIn) return checkIn.status;
  if (!isHabitScheduledOnDate(habit, dateKey)) return "rest_day";
  return "not_recorded";
}

/**
 * Computes strictly deterministic habit streaks and 7-day adherence.
 * Never treats `not_recorded` as `not_completed` (failed).
 */
export function calculateHabitMetrics(params: {
  habit: HabitRecord;
  checkIns: HabitCheckInRecord[];
  dateKey: string;
}): HabitMetrics {
  const { habit, checkIns, dateKey } = params;
  const byDate = new Map<string, HabitCheckInRecord>();
  for (const ci of checkIns) {
    if (ci.habitId === habit.id) {
      byDate.set(ci.dateKey, ci);
    }
  }

  let scheduledDaysLast7 = 0;
  let completedDaysLast7 = 0;
  let notRecordedDaysLast7 = 0;
  let skippedDaysLast7 = 0;
  let missedDaysLast7 = 0;

  for (let i = 0; i < 7; i++) {
    const dk = shiftLocalDateKey(dateKey, -i);
    if (!isHabitScheduledOnDate(habit, dk)) continue;
    scheduledDaysLast7++;
    const status = resolveCheckInStatus(habit, dk, byDate.get(dk));
    if (status === "completed") completedDaysLast7++;
    else if (status === "not_completed") missedDaysLast7++;
    else if (status === "skipped") skippedDaysLast7++;
    else if (status === "not_recorded") notRecordedDaysLast7++;
  }

  const denominator =
    habit.frequency === "weekly_target" && habit.schedule?.weeklyTargetCount
      ? Math.max(1, habit.schedule.weeklyTargetCount)
      : scheduledDaysLast7;

  const hasRecordedActivity = completedDaysLast7 + missedDaysLast7 > 0;
  const adherencePct =
    denominator > 0 && hasRecordedActivity
      ? Math.min(100, roundInt((completedDaysLast7 / denominator) * 100))
      : null;

  // Current streak walking backward from dateKey (rest days & skipped preserve streak)
  let currentStreak = 0;
  for (let i = 0; i < 90; i++) {
    const dk = shiftLocalDateKey(dateKey, -i);
    if (dk < habit.startDateKey) break;
    if (!isHabitScheduledOnDate(habit, dk)) continue;
    const status = resolveCheckInStatus(habit, dk, byDate.get(dk));
    if (status === "completed") {
      currentStreak++;
    } else if (status === "rest_day" || status === "skipped") {
      continue;
    } else if (i === 0 && status === "not_recorded") {
      // Today hasn't ended yet; don't break streak before user checks in
      continue;
    } else {
      break;
    }
  }

  // Best streak over the sorted check-ins window
  const sortedDates = Array.from(byDate.keys()).sort((a, b) => a.localeCompare(b));
  let bestStreak = currentStreak;
  let running = 0;
  let prevCompletedDate: string | null = null;
  for (const dk of sortedDates) {
    const ci = byDate.get(dk);
    if (!ci || ci.status !== "completed") {
      if (ci?.status === "not_completed") {
        running = 0;
        prevCompletedDate = null;
      }
      continue;
    }
    if (prevCompletedDate === null) {
      running = 1;
    } else {
      let onlyRestOrSkipped = true;
      let cursor = shiftLocalDateKey(prevCompletedDate, 1);
      while (cursor < dk) {
        const s = resolveCheckInStatus(habit, cursor, byDate.get(cursor));
        if (isHabitScheduledOnDate(habit, cursor) && s !== "skipped" && s !== "rest_day") {
          onlyRestOrSkipped = false;
          break;
        }
        cursor = shiftLocalDateKey(cursor, 1);
      }
      running = onlyRestOrSkipped ? running + 1 : 1;
    }
    prevCompletedDate = dk;
    if (running > bestStreak) bestStreak = running;
  }

  const todayStatus = resolveCheckInStatus(habit, dateKey, byDate.get(dateKey));
  const isScheduledToday = isHabitScheduledOnDate(habit, dateKey);

  let adaptiveHint: HabitMetrics["adaptiveHint"] = "steady";
  let adaptiveMessage = "Keep checking in steadily to build long-term momentum.";

  if (!hasRecordedActivity) {
    adaptiveHint = "insufficient_data";
    adaptiveMessage =
      "Not enough check-ins yet to evaluate consistency. Unrecorded days are not counted as misses.";
  } else if (adherencePct !== null && adherencePct >= 85 && completedDaysLast7 >= 3) {
    adaptiveHint = "celebrate";
    adaptiveMessage = `Strong consistency (${adherencePct}% this week). Consider keeping this rhythm or opting into a slight next-level challenge.`;
  } else if (missedDaysLast7 >= 3 || (adherencePct !== null && adherencePct < 45 && missedDaysLast7 >= 2)) {
    adaptiveHint = "simplify";
    adaptiveMessage =
      "This habit has been tough to hit recently. You might try a smaller target or fewer scheduled days — adjustments are always up to you.";
  }

  return {
    habitId: habit.id,
    title: habit.title,
    category: habit.category,
    scheduledDaysLast7,
    completedDaysLast7,
    notRecordedDaysLast7,
    skippedDaysLast7,
    missedDaysLast7,
    adherencePct,
    currentStreak,
    bestStreak,
    todayStatus,
    isScheduledToday,
    adaptiveHint,
    adaptiveMessage,
  };
}
