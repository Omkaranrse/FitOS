export type BiologicalSex = "female" | "male" | "prefer_not_to_say";

export type PrimaryGoal =
  | "weight_loss"
  | "fat_loss_muscle_retention"
  | "muscle_gain"
  | "weight_maintenance"
  | "general_fitness";

export type ActivityLevel =
  | "sedentary"
  | "lightly_active"
  | "moderately_active"
  | "very_active"
  | "extra_active";

export type WorkoutExperience = "beginner" | "intermediate" | "advanced";

export type FoodPreference = "vegetarian" | "vegan" | "non_vegetarian";

export type EggsPreference = "eats_eggs" | "no_eggs";

export type FoodBudget = "budget_friendly" | "moderate" | "flexible";

export type WorkoutTiming = "early_morning" | "morning" | "afternoon" | "evening" | "flexible";

export interface PersonalInfo {
  name: string;
  age: number;
  biologicalSex: BiologicalSex;
}

export interface BodyMeasurements {
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
}

export interface HealthGoalsProfile {
  primaryGoal: PrimaryGoal;
  targetTimelineWeeks?: number;
}

export interface LifestyleProfile {
  activityLevel: ActivityLevel;
  occupation: string;
  workoutFrequencyPerWeek: number;
  workoutExperience: WorkoutExperience;
  wakeUpTime: string; // HH:mm
  sleepTime: string; // HH:mm
  workSchedule: string;
  workoutTiming: WorkoutTiming;
}

export interface DietaryPreferences {
  foodPreference: FoodPreference;
  eggsPreference: EggsPreference;
  allergies: string[];
  dietaryRestrictions: string[];
  dislikedFoods: string[];
  cuisinePreferences: string[];
  foodBudget: FoodBudget;
}

export interface HealthConsiderations {
  conditions: string[];
  notes: string;
}

export interface CalculatedTargets {
  bmi: number;
  bmiCategory: "underweight" | "normal" | "overweight" | "obese";
  estimatedBmr: number;
  estimatedTdee: number;
  targetCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  waterMl: number;
  dailySteps: number;
  sleepHours: number;
  weeklyRateKg: number;
  estimatedWeeksToGoal?: number;
  assumptions: string[];
  safetyNotes: string[];
  formulaVersion: string;
  calculatedAt: string;
}

/**
 * Normalized profile contract designed for direct future mapping to PostgreSQL tables
 * (`user_profiles`, `body_measurements`, `health_goals`, `lifestyle_profiles`,
 * `dietary_preferences`, `health_considerations`, `calculated_targets`).
 */
export interface UserHealthProfile {
  schemaVersion: 1;
  onboardingCompleted: boolean;
  onboardingCompletedAt?: string;
  updatedAt: string;
  personal: PersonalInfo;
  measurements: BodyMeasurements;
  goals: HealthGoalsProfile;
  lifestyle: LifestyleProfile;
  dietary: DietaryPreferences;
  health: HealthConsiderations;
  calculatedTargets: CalculatedTargets;
}

export interface OnboardingDraft {
  currentStep: number;
  updatedAt: string;
  data: OnboardingFormData;
}

export interface OnboardingFormData {
  // Step 1: Personal & measurements
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  biologicalSex: BiologicalSex;
  // Step 2: Goals
  primaryGoal: PrimaryGoal;
  targetWeightKg: number;
  targetTimelineWeeks?: number;
  // Step 3: Activity & training
  activityLevel: ActivityLevel;
  occupation: string;
  workoutFrequencyPerWeek: number;
  workoutExperience: WorkoutExperience;
  // Step 4: Food & restrictions
  foodPreference: FoodPreference;
  eggsPreference: EggsPreference;
  allergiesText: string;
  dietaryRestrictionsText: string;
  dislikedFoodsText: string;
  // Step 5: Cuisines & budget
  cuisinePreferences: string[];
  foodBudget: FoodBudget;
  // Step 6: Rhythm & health considerations
  wakeUpTime: string;
  sleepTime: string;
  workSchedule: string;
  workoutTiming: WorkoutTiming;
  healthConditionsText: string;
  healthNotes: string;
}
