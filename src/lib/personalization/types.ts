import type { DailyActionItem, GoalRecord, HabitMetrics } from "../coaching/types";
import type { DailyIntelligenceSummary, HealthInsightCandidate } from "../intelligence/types";
import type { WeightForecast } from "../predictions/types";

export type FeedbackType =
  | "helpful"
  | "not_relevant"
  | "completed"
  | "not_interested"
  | "try_later";

export type CoachingTone = "calm" | "direct" | "encouraging";

export interface PersonalizationPreferenceItem {
  id: string;
  key: string;
  value: unknown;
  source: string;
  confidence: number;
  isExplicit: boolean;
  enabled: boolean;
  updatedAt: string;
}

export interface EffectivePreferences {
  coachingTone: CoachingTone;
  behavioralPersonalizationEnabled: boolean;
  preferredWorkoutTypes: string[];
  preferredCuisines: string[];
  foodDislikes: string[];
  budgetPreference: string | null;
  routineNotes: string | null;
  items: PersonalizationPreferenceItem[];
}

export interface RankedRecommendation {
  key: string;
  category: HealthInsightCandidate["category"] | "meal_planning";
  title: string;
  reason: string;
  evidence: string[];
  destination: string;
  score: number;
  priority: "low" | "medium" | "high";
  recommendedAction?: string;
}

export interface MealSuggestion {
  recipeId: string;
  title: string;
  mealType: string;
  cuisine: string;
  prepMinutes: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fitReason: string;
}

export interface UnifiedDailyPlan {
  dateKey: string;
  priorities: DailyActionItem[];
  nutrition: {
    caloriesConsumed: number;
    calorieTarget: number | null;
    proteinGrams: number;
    proteinTarget: number | null;
    proteinRemainingGrams: number | null;
    plannedMeals: Array<{ id: string; title: string; mealType: string; isPrepared: boolean; calories: number }>;
    suggestions: MealSuggestion[];
  };
  hydration: {
    waterMlToday: number;
    targetMl: number | null;
    completionPct: number | null;
  };
  movement: {
    workoutsToday: number;
    workoutsLast7Days: number;
    minutesLast7Days: number;
    stepsAvailable: false;
  };
  habits: {
    scheduledToday: HabitMetrics[];
    restDayCount: number;
  };
  recovery: {
    sleepAvailable: boolean;
    latestDurationHours: number | null;
    targetHours: number | null;
  };
  generatedAt: string;
}

export interface PersonalizedHealthContext {
  dateKey: string;
  profile: {
    displayName: string;
    primaryGoal: string;
    foodPreference: string;
    allergies: string[];
    dietaryRestrictions: string[];
    dislikedFoods: string[];
    cuisinePreferences: string[];
    foodBudget: string;
    workSchedule: string;
    workoutTiming: string;
    targetCalories: number;
    proteinGrams: number;
    waterMl: number;
    dailySteps: number;
    sleepHours: number;
  } | null;
  goals: GoalRecord[];
  preferences: EffectivePreferences;
  intelligence: DailyIntelligenceSummary;
  weightTrend: {
    available: boolean;
    confidence: WeightForecast["meta"]["confidence"];
    slopeKgPerWeek: number | null;
  };
  activeHabits: HabitMetrics[];
  recommendations: RankedRecommendation[];
  generatedAt: string;
}
