import { z } from "zod";
import type { OnboardingFormData } from "./types";

export const onboardingSchema = z.object({
  // Step 1
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name (at least 2 characters).")
    .max(50, "Keep your name under 50 characters."),
  age: z
    .number({ message: "Please enter a valid age." })
    .int("Age must be a whole number.")
    .min(18, "FitOS target estimates are designed for adults aged 18+.")
    .max(100, "Please enter an age between 18 and 100."),
  heightCm: z
    .number({ message: "Please enter your height in cm." })
    .min(120, "Height must be at least 120 cm.")
    .max(240, "Height must be 240 cm or less."),
  weightKg: z
    .number({ message: "Please enter your current weight in kg." })
    .min(35, "Weight must be at least 35 kg.")
    .max(250, "Weight must be 250 kg or less."),
  biologicalSex: z.enum(["female", "male", "prefer_not_to_say"]),

  // Step 2
  primaryGoal: z.enum([
    "weight_loss",
    "fat_loss_muscle_retention",
    "muscle_gain",
    "weight_maintenance",
    "general_fitness",
  ]),
  targetWeightKg: z
    .number({ message: "Please enter a target weight in kg." })
    .min(35, "Target weight must be at least 35 kg.")
    .max(250, "Target weight must be 250 kg or less."),
  targetTimelineWeeks: z
    .number({ message: "Timeline must be a number of weeks." })
    .int("Timeline must be whole weeks.")
    .min(4, "Choose at least 4 weeks for safe pacing.")
    .max(104, "Timeline can be up to 104 weeks.")
    .optional(),

  // Step 3
  activityLevel: z.enum([
    "sedentary",
    "lightly_active",
    "moderately_active",
    "very_active",
    "extra_active",
  ]),
  occupation: z
    .string()
    .trim()
    .min(2, "Briefly describe your day-to-day occupation.")
    .max(80, "Keep occupation under 80 characters."),
  workoutFrequencyPerWeek: z
    .number({ message: "Select how many days per week you train." })
    .int()
    .min(0, "Cannot be negative.")
    .max(7, "Maximum 7 days per week."),
  workoutExperience: z.enum(["beginner", "intermediate", "advanced"]),

  // Step 4
  foodPreference: z.enum(["vegetarian", "vegan", "non_vegetarian"]),
  eggsPreference: z.enum(["eats_eggs", "no_eggs"]),
  allergiesText: z.string().max(240, "Keep allergies summary under 240 characters."),
  dietaryRestrictionsText: z
    .string()
    .max(240, "Keep dietary restrictions under 240 characters."),
  dislikedFoodsText: z.string().max(240, "Keep disliked foods under 240 characters."),

  // Step 5
  cuisinePreferences: z
    .array(z.string())
    .min(1, "Select at least one cuisine you enjoy."),
  foodBudget: z.enum(["budget_friendly", "moderate", "flexible"]),

  // Step 6
  wakeUpTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format."),
  sleepTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format."),
  workSchedule: z
    .string()
    .trim()
    .min(2, "Share a brief note on your college or work schedule.")
    .max(100, "Keep schedule under 100 characters."),
  workoutTiming: z.enum(["early_morning", "morning", "afternoon", "evening", "flexible"]),
  healthConditionsText: z.string().max(240, "Keep notes under 240 characters."),
  healthNotes: z.string().max(320, "Keep notes under 320 characters."),
});

export type OnboardingSchemaValues = z.infer<typeof onboardingSchema>;

export const ONBOARDING_STEP_FIELDS: Record<number, Array<keyof OnboardingFormData>> = {
  0: ["name", "age", "heightCm", "weightKg", "biologicalSex"],
  1: ["primaryGoal", "targetWeightKg", "targetTimelineWeeks"],
  2: ["activityLevel", "occupation", "workoutFrequencyPerWeek", "workoutExperience"],
  3: ["foodPreference", "eggsPreference", "allergiesText", "dietaryRestrictionsText", "dislikedFoodsText"],
  4: ["cuisinePreferences", "foodBudget"],
  5: ["wakeUpTime", "sleepTime", "workSchedule", "workoutTiming", "healthConditionsText", "healthNotes"],
  6: [],
};

export const DEFAULT_ONBOARDING_VALUES: OnboardingFormData = {
  name: "",
  age: 26,
  heightCm: 170,
  weightKg: 70,
  biologicalSex: "prefer_not_to_say",
  primaryGoal: "fat_loss_muscle_retention",
  targetWeightKg: 66,
  targetTimelineWeeks: 12,
  activityLevel: "moderately_active",
  occupation: "Desk / Hybrid work",
  workoutFrequencyPerWeek: 3,
  workoutExperience: "intermediate",
  foodPreference: "vegetarian",
  eggsPreference: "eats_eggs",
  allergiesText: "",
  dietaryRestrictionsText: "",
  dislikedFoodsText: "",
  cuisinePreferences: ["Indian", "Mediterranean"],
  foodBudget: "moderate",
  wakeUpTime: "07:00",
  sleepTime: "23:00",
  workSchedule: "9:00 AM – 6:00 PM",
  workoutTiming: "evening",
  healthConditionsText: "",
  healthNotes: "",
};

export function splitCommaList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
