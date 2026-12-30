import { z } from "zod";

export const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const goalCategorySchema = z.enum([
  "weight",
  "nutrition",
  "protein",
  "hydration",
  "activity",
  "workout",
  "sleep",
  "wellness",
]);

export const goalFrequencySchema = z.enum(["daily", "weekly", "overall"]);
export const goalStatusSchema = z.enum(["active", "paused", "completed", "archived"]);
export const goalPrioritySchema = z.enum(["low", "medium", "high"]);

export const createGoalSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(400).optional(),
  category: goalCategorySchema,
  targetValue: z.number().finite().positive().max(100000).nullable().optional(),
  unit: z.string().trim().max(24).nullable().optional(),
  frequency: goalFrequencySchema.default("daily"),
  startDateKey: dateKeySchema.optional(),
  targetDateKey: dateKeySchema.nullable().optional(),
  currentValue: z.number().finite().min(0).max(100000).nullable().optional(),
  priority: goalPrioritySchema.default("medium"),
  linkedMetric: z.string().trim().max(40).nullable().optional(),
});

export const updateGoalSchema = createGoalSchema.partial().extend({
  status: goalStatusSchema.optional(),
});

export const habitFrequencySchema = z.enum([
  "daily",
  "weekdays",
  "weekly_target",
  "custom",
]);
export const habitStatusSchema = z.enum(["active", "paused", "completed"]);
export const checkInStatusSchema = z.enum([
  "completed",
  "not_completed",
  "skipped",
  "rest_day",
]);

export const habitScheduleSchema = z
  .object({
    daysOfWeek: z.array(z.number().int().min(0).max(6)).max(7).optional(),
    weeklyTargetCount: z.number().int().min(1).max(7).optional(),
  })
  .nullable()
  .optional();

export const createHabitSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(300).optional(),
  category: goalCategorySchema,
  frequency: habitFrequencySchema.default("daily"),
  schedule: habitScheduleSchema,
  targetValue: z.number().finite().positive().max(10000).nullable().optional(),
  unit: z.string().trim().max(24).nullable().optional(),
  preferredTime: z.string().trim().max(24).nullable().optional(),
  startDateKey: dateKeySchema.optional(),
});

export const updateHabitSchema = createHabitSchema.partial().extend({
  status: habitStatusSchema.optional(),
});

export const upsertCheckInSchema = z.object({
  dateKey: dateKeySchema.optional(),
  status: checkInStatusSchema,
  actualValue: z.number().finite().min(0).max(100000).nullable().optional(),
  note: z.string().trim().max(300).nullable().optional(),
});
