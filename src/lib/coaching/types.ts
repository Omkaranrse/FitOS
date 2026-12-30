export type GoalCategory =
  | "weight"
  | "nutrition"
  | "protein"
  | "hydration"
  | "activity"
  | "workout"
  | "sleep"
  | "wellness";

export type GoalFrequency = "daily" | "weekly" | "overall";
export type GoalStatus = "active" | "paused" | "completed" | "archived";
export type GoalPriority = "low" | "medium" | "high";

export type HabitFrequency = "daily" | "weekdays" | "weekly_target" | "custom";
export type HabitStatus = "active" | "paused" | "completed";
export type CheckInStatus =
  | "completed"
  | "not_completed"
  | "not_recorded"
  | "skipped"
  | "rest_day";

export interface HabitSchedule {
  /** 0 = Sunday, 1 = Monday, ..., 6 = Saturday */
  daysOfWeek?: number[];
  /** Number of target completions per week when frequency = weekly_target */
  weeklyTargetCount?: number;
}

export interface GoalRecord {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  targetValue: number | null;
  unit: string | null;
  frequency: GoalFrequency;
  startDateKey: string;
  targetDateKey: string | null;
  currentValue: number | null;
  status: GoalStatus;
  priority: GoalPriority;
  linkedMetric: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HabitCheckInRecord {
  id: string;
  habitId: string;
  dateKey: string;
  status: Exclude<CheckInStatus, "not_recorded">;
  actualValue: number | null;
  note: string | null;
  completedAt: string | null;
}

export interface HabitRecord {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  frequency: HabitFrequency;
  schedule: HabitSchedule | null;
  targetValue: number | null;
  unit: string | null;
  preferredTime: string | null;
  startDateKey: string;
  status: HabitStatus;
  createdAt: string;
  updatedAt: string;
}

export interface HabitMetrics {
  habitId: string;
  title: string;
  category: GoalCategory;
  scheduledDaysLast7: number;
  completedDaysLast7: number;
  notRecordedDaysLast7: number;
  skippedDaysLast7: number;
  missedDaysLast7: number;
  adherencePct: number | null;
  currentStreak: number;
  bestStreak: number;
  todayStatus: CheckInStatus;
  isScheduledToday: boolean;
  adaptiveHint: "celebrate" | "simplify" | "steady" | "insufficient_data";
  adaptiveMessage: string;
}

export interface HabitRecommendation {
  candidateKey: string;
  category: GoalCategory;
  title: string;
  description: string;
  frequency: HabitFrequency;
  schedule: HabitSchedule | null;
  targetValue: number | null;
  unit: string | null;
  explanation: string;
  evidence: string[];
}

export interface DailyActionItem {
  id: string;
  title: string;
  subtitle: string;
  category: GoalCategory | "consistency";
  source: "habit" | "goal" | "intelligence";
  destination:
    | "/habits"
    | "/goals"
    | "/nutrition"
    | "/water"
    | "/body"
    | "/activity"
    | "/sleep"
    | "/meal-planner";
  completed: boolean;
  status: CheckInStatus | "pending";
  habitId?: string;
}

export interface WeeklyCoachingReview {
  weekStartKey: string;
  weekEndKey: string;
  goalsActive: number;
  goalsCompleted: number;
  habitsEvaluated: number;
  overallAdherencePct: number | null;
  previousWeekAdherencePct: number | null;
  adherenceDeltaPct: number | null;
  mostConsistentHabit: { title: string; adherencePct: number } | null;
  habitNeedingAttention: { title: string; adherencePct: number; missedDays: number } | null;
  totalCompletedCheckIns: number;
  totalScheduledDays: number;
  totalNotRecordedDays: number;
  summaryText: string;
  nextWeekFocus: string[];
  aiSource: "groq" | "deterministic-fallback";
  aiModel?: string;
}
