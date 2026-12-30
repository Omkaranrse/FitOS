import type {
  HabitCheckIn,
  UserGoal,
  UserHabit,
} from "@prisma/client";
import type {
  CheckInStatus,
  GoalCategory,
  GoalFrequency,
  GoalPriority,
  GoalRecord,
  GoalStatus,
  HabitCheckInRecord,
  HabitFrequency,
  HabitRecord,
  HabitSchedule,
  HabitStatus,
} from "./types";

export function mapPrismaGoal(row: UserGoal): GoalRecord {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as GoalCategory,
    targetValue: row.targetValue !== null ? Number(row.targetValue) : null,
    unit: row.unit,
    frequency: row.frequency as GoalFrequency,
    startDateKey: row.startDateKey,
    targetDateKey: row.targetDateKey,
    currentValue: row.currentValue !== null ? Number(row.currentValue) : null,
    status: row.status as GoalStatus,
    priority: row.priority as GoalPriority,
    linkedMetric: row.linkedMetric,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapPrismaHabit(row: UserHabit): HabitRecord {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as GoalCategory,
    frequency: row.frequency as HabitFrequency,
    schedule: (row.scheduleJson as HabitSchedule | null) ?? null,
    targetValue: row.targetValue !== null ? Number(row.targetValue) : null,
    unit: row.unit,
    preferredTime: row.preferredTime,
    startDateKey: row.startDateKey,
    status: row.status as HabitStatus,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapPrismaCheckIn(row: HabitCheckIn): HabitCheckInRecord {
  return {
    id: row.id,
    habitId: row.habitId,
    dateKey: row.dateKey,
    status: row.status as Exclude<CheckInStatus, "not_recorded">,
    actualValue: row.actualValue !== null ? Number(row.actualValue) : null,
    note: row.note,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  };
}

export function sanitizeNote(input: string | null | undefined): string | null {
  if (!input) return null;
  const cleaned = input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  return cleaned ? cleaned.slice(0, 300) : null;
}
