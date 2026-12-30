import { z } from "zod";

export const addMealSchema = z.object({
  name: z.string().trim().min(2, "Enter a meal name").max(80, "Keep the name under 80 characters"),
  category: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  time: z.string().trim().min(3, "Enter a time"),
  calories: z.number().int().min(10, "At least 10 kcal").max(3500, "Max 3,500 kcal"),
  protein: z.number().min(0, "Cannot be negative").max(250, "Max 250g"),
  carbs: z.number().min(0, "Cannot be negative").max(400, "Max 400g"),
  fat: z.number().min(0, "Cannot be negative").max(200, "Max 200g"),
  notes: z.string().max(160).optional(),
});

export type AddMealFormValues = z.infer<typeof addMealSchema>;

export const customWaterSchema = z.object({
  amountMl: z
    .number()
    .int()
    .min(50, "Minimum 50 ml")
    .max(2000, "Maximum 2,000 ml per entry"),
  label: z.string().trim().min(2, "Enter a short label").max(40),
});

export type CustomWaterFormValues = z.infer<typeof customWaterSchema>;

export const logWeightSchema = z.object({
  weightKg: z.number().min(30, "Enter a valid weight").max(250, "Enter a valid weight"),
  bodyFatPct: z.number().min(4).max(60).optional(),
  date: z.string().min(8, "Select a date"),
});

export type LogWeightFormValues = z.infer<typeof logWeightSchema>;

export const logWorkoutSchema = z.object({
  title: z.string().trim().min(2, "Enter a session title").max(60),
  type: z.enum(["strength", "cardio", "mobility", "walking", "recovery"]),
  durationMin: z.number().int().min(5, "At least 5 min").max(300, "Max 300 min"),
  caloriesBurned: z.number().int().min(10).max(2500),
  intensity: z.enum(["low", "moderate", "high"]),
});

export type LogWorkoutFormValues = z.infer<typeof logWorkoutSchema>;

export const settingsSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(50),
  location: z.string().trim().min(2).max(60),
  weeklyFocus: z.string().trim().min(3).max(120),
  unitSystem: z.enum(["metric", "imperial"]),
  calories: z.number().int().min(1200).max(5000),
  proteinGrams: z.number().int().min(40).max(320),
  carbsGrams: z.number().int().min(50).max(600),
  fatGrams: z.number().int().min(25).max(200),
  waterMl: z.number().int().min(1000).max(6000),
  steps: z.number().int().min(2000).max(30000),
  activeMinutes: z.number().int().min(15).max(240),
  sleepHours: z.number().min(5).max(11),
  targetWeightKg: z.number().min(35).max(220),
  notificationsEnabled: z.boolean(),
  hydrationReminders: z.boolean(),
  sleepReminders: z.boolean(),
});

export type SettingsFormValues = z.infer<typeof settingsSchema>;
