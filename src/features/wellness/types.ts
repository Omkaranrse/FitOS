export type MealCategory = "breakfast" | "lunch" | "dinner" | "snack";
export type DateRangeKey = "7D" | "30D" | "90D" | "1Y";
export type UnitSystem = "metric" | "imperial";

export interface MacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealEntry {
  id: string;
  name: string;
  category: MealCategory;
  time: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  thumbnail: string;
  notes?: string;
}

export interface WaterLogEntry {
  id: string;
  amountMl: number;
  time: string;
  label: string;
}

export interface WeightEntry {
  id: string;
  date: string; // ISO YYYY-MM-DD
  label: string;
  weightKg: number;
  bodyFatPct?: number;
  muscleMassKg?: number;
}

export interface WorkoutEntry {
  id: string;
  title: string;
  type: "strength" | "cardio" | "mobility" | "walking" | "recovery";
  durationMin: number;
  caloriesBurned: number;
  intensity: "low" | "moderate" | "high";
  time: string;
  dateLabel: string;
}

export interface SleepDay {
  day: string;
  date: string;
  durationHours: number;
  score: number;
  deepMin: number;
  remMin: number;
  lightMin: number;
  awakeMin: number;
  bedtime: string;
  wakeTime: string;
}

export interface PlannedMeal {
  id: string;
  day: string; // Mon..Sun
  category: MealCategory;
  title: string;
  calories: number;
  protein: number;
  thumbnail: string;
  prepMin: number;
}

export interface InsightItem {
  id: string;
  title: string;
  summary: string;
  category: "recovery" | "nutrition" | "hydration" | "activity";
  metric: string;
  trend: "up" | "down" | "steady";
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  kind: "insight" | "reminder" | "milestone";
}

export interface CoachMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
  timestamp: string;
  tag?: string;
}

export interface WellnessProfile {
  name: string;
  email: string;
  roleLabel: string;
  location: string;
  age: number;
  heightCm: number;
  unitSystem: UnitSystem;
  weeklyFocus: string;
  notificationsEnabled: boolean;
  hydrationReminders: boolean;
  sleepReminders: boolean;
}

export interface WellnessGoals {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  waterMl: number;
  steps: number;
  activeMinutes: number;
  sleepHours: number;
  targetWeightKg: number;
}

export interface WellnessState {
  profile: WellnessProfile;
  goals: WellnessGoals;
  meals: MealEntry[];
  waterLogs: WaterLogEntry[];
  weightHistory: WeightEntry[];
  workouts: WorkoutEntry[];
  sleepHistory: SleepDay[];
  weeklyPlan: PlannedMeal[];
  insights: InsightItem[];
  notifications: NotificationItem[];
  coachMessages: CoachMessage[];
  stepsToday: number;
  activeCaloriesBurned: number;
  restingHeartRate: number;
  hrvMs: number;
  streakDays: number;
}
