import { z } from "zod";
import {
  foodRecordSchema,
  mealLogEntrySchema,
} from "../nutrition/schemas/nutrition-schemas";

export const MIGRATION_VERSION = 1;

const migratedProfileSchema = z.object({
  schemaVersion: z.literal(1),
  onboardingCompleted: z.boolean(),
  personal: z.object({
    name: z.string().min(1),
    age: z.number().int().min(18).max(100),
    biologicalSex: z.enum(["female", "male", "prefer_not_to_say"]),
  }),
  measurements: z.object({
    heightCm: z.number().min(120).max(240),
    weightKg: z.number().min(35).max(250),
    targetWeightKg: z.number().min(35).max(250),
  }),
  goals: z.object({
    primaryGoal: z.enum([
      "weight_loss",
      "fat_loss_muscle_retention",
      "muscle_gain",
      "weight_maintenance",
      "general_fitness",
    ]),
    targetTimelineWeeks: z.number().int().optional(),
  }),
  lifestyle: z.object({
    activityLevel: z.enum([
      "sedentary",
      "lightly_active",
      "moderately_active",
      "very_active",
      "extra_active",
    ]),
    occupation: z.string(),
    workoutFrequencyPerWeek: z.number().int().min(0).max(7),
    workoutExperience: z.enum(["beginner", "intermediate", "advanced"]),
    wakeUpTime: z.string(),
    sleepTime: z.string(),
    workSchedule: z.string(),
    workoutTiming: z.enum(["early_morning", "morning", "afternoon", "evening", "flexible"]),
  }),
  dietary: z.object({
    foodPreference: z.enum(["vegetarian", "vegan", "non_vegetarian"]),
    eggsPreference: z.enum(["eats_eggs", "no_eggs"]),
    allergies: z.array(z.string()),
    dietaryRestrictions: z.array(z.string()),
    dislikedFoods: z.array(z.string()),
    cuisinePreferences: z.array(z.string()),
    foodBudget: z.enum(["budget_friendly", "moderate", "flexible"]),
  }),
  health: z.object({
    conditions: z.array(z.string()),
    notes: z.string(),
  }),
});

export const migrationPayloadSchema = z.object({
  migrationKey: z.string().min(8).max(120),
  migrationVersion: z.literal(1),
  profile: migratedProfileSchema.nullable(),
  customFoods: z.array(foodRecordSchema).max(500),
  foodPreferences: z
    .object({
      recentSearches: z.array(z.string()).max(20),
      favoriteFoodIds: z.array(z.string()).max(500),
    })
    .nullable(),
  mealLogs: z.array(mealLogEntrySchema).max(5000),
  weightLogs: z
    .array(
      z.object({
        id: z.string(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        weightKg: z.number().min(30).max(250),
        bodyFatPct: z.number().min(4).max(60).optional(),
        muscleMassKg: z.number().min(10).max(120).optional(),
      })
    )
    .max(2000),
  hydrationLogs: z
    .array(
      z.object({
        id: z.string(),
        dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        amountMl: z.number().int().min(10).max(3000),
        label: z.string(),
      })
    )
    .max(2000),
  workoutLogs: z
    .array(
      z.object({
        id: z.string(),
        dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        title: z.string(),
        type: z.enum(["strength", "cardio", "mobility", "walking", "recovery"]),
        durationMin: z.number().int().min(1).max(600),
        caloriesBurned: z.number().int().min(0).max(4000),
        intensity: z.enum(["low", "moderate", "high"]),
      })
    )
    .max(2000),
  sleepLogs: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        durationHours: z.number().min(1).max(16),
        score: z.number().int().min(0).max(100),
        deepMin: z.number().int().min(0).max(600),
        remMin: z.number().int().min(0).max(600),
        lightMin: z.number().int().min(0).max(800),
        awakeMin: z.number().int().min(0).max(400),
        bedtime: z.string(),
        wakeTime: z.string(),
      })
    )
    .max(1000),
});

export type MigrationPayload = z.infer<typeof migrationPayloadSchema>;

export interface MigrationReport {
  migrationKey: string;
  status: "completed" | "partial" | "failed";
  profilesImported: number;
  customFoodsImported: number;
  mealEntriesImported: number;
  weightRecordsImported: number;
  hydrationRecordsImported: number;
  activityRecordsImported: number;
  sleepRecordsImported: number;
  skippedRecords: number;
  failedRecords: number;
  notes: string[];
}

export interface LocalSnapshotPreview {
  payload: MigrationPayload;
  malformedCount: number;
  totalValidRecords: number;
}

/**
 * Pure validator that separates valid vs malformed local records without
 * modifying or discarding the original localStorage data.
 */
export function buildMigrationPayloadFromRaw(
  raw: {
    profile?: unknown;
    customFoods?: unknown[];
    foodPreferences?: unknown;
    mealLogs?: unknown[];
    weightLogs?: unknown[];
    hydrationLogs?: unknown[];
    workoutLogs?: unknown[];
    sleepLogs?: unknown[];
  },
  migrationKey: string
): LocalSnapshotPreview {
  let malformedCount = 0;

  const profileRes = raw.profile ? migratedProfileSchema.safeParse(raw.profile) : null;
  if (raw.profile && !profileRes?.success) malformedCount += 1;

  const customFoods = (raw.customFoods ?? []).filter((item) => {
    const ok = foodRecordSchema.safeParse(item).success;
    if (!ok) malformedCount += 1;
    return ok;
  }) as MigrationPayload["customFoods"];

  const mealLogs = (raw.mealLogs ?? []).filter((item) => {
    const ok = mealLogEntrySchema.safeParse(item).success;
    if (!ok) malformedCount += 1;
    return ok;
  }) as MigrationPayload["mealLogs"];

  const prefRes = raw.foodPreferences
    ? z
        .object({
          recentSearches: z.array(z.string()),
          favoriteFoodIds: z.array(z.string()),
        })
        .safeParse(raw.foodPreferences)
    : null;
  if (raw.foodPreferences && !prefRes?.success) malformedCount += 1;

  const weightLogs = (raw.weightLogs ?? []).filter((item) => {
    const ok = migrationPayloadSchema.shape.weightLogs.element.safeParse(item).success;
    if (!ok) malformedCount += 1;
    return ok;
  }) as MigrationPayload["weightLogs"];

  const hydrationLogs = (raw.hydrationLogs ?? []).filter((item) => {
    const ok = migrationPayloadSchema.shape.hydrationLogs.element.safeParse(item).success;
    if (!ok) malformedCount += 1;
    return ok;
  }) as MigrationPayload["hydrationLogs"];

  const workoutLogs = (raw.workoutLogs ?? []).filter((item) => {
    const ok = migrationPayloadSchema.shape.workoutLogs.element.safeParse(item).success;
    if (!ok) malformedCount += 1;
    return ok;
  }) as MigrationPayload["workoutLogs"];

  const sleepLogs = (raw.sleepLogs ?? []).filter((item) => {
    const ok = migrationPayloadSchema.shape.sleepLogs.element.safeParse(item).success;
    if (!ok) malformedCount += 1;
    return ok;
  }) as MigrationPayload["sleepLogs"];

  const payload: MigrationPayload = {
    migrationKey,
    migrationVersion: 1,
    profile: profileRes?.success ? profileRes.data : null,
    customFoods,
    foodPreferences: prefRes?.success ? prefRes.data : null,
    mealLogs,
    weightLogs,
    hydrationLogs,
    workoutLogs,
    sleepLogs,
  };

  const totalValidRecords =
    (payload.profile ? 1 : 0) +
    payload.customFoods.length +
    payload.mealLogs.length +
    payload.weightLogs.length +
    payload.hydrationLogs.length +
    payload.workoutLogs.length +
    payload.sleepLogs.length;

  return { payload, malformedCount, totalValidRecords };
}
