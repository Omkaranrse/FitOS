export type InsightCategory =
  | "nutrition"
  | "hydration"
  | "weight"
  | "activity"
  | "sleep"
  | "consistency";

export type InsightPriority = "low" | "medium" | "high";

export type InsightStatus = "active" | "completed" | "dismissed" | "expired";

export interface HealthInsightCandidate {
  id: string;
  category: InsightCategory;
  title: string;
  factualSummary: string;
  actualValue?: number;
  targetValue?: number;
  unit?: string;
  priority: InsightPriority;
  evidence: string[];
  recommendedAction?: string;
  destination:
    | "/nutrition"
    | "/water"
    | "/body"
    | "/activity"
    | "/sleep"
    | "/meal-planner"
    | "/progress";
}

export interface IntelligenceProfileInput {
  displayName?: string;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  targetWeightKg?: number;
  primaryGoal?: string;
  activityLevel?: string;
  foodPreference?: string;
  allergies?: string[];
  dietaryRestrictions?: string[];
  cuisinePreferences?: string[];
  targetCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  waterMl: number;
  dailySteps: number;
  sleepHours: number;
}

export interface IntelligenceMealInput {
  localDateKey: string;
  mealType: string;
  loggedAt?: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface IntelligenceHydrationInput {
  localDateKey: string;
  amountMl: number;
}

export interface IntelligenceWeightInput {
  localDateKey: string;
  weightKg: number;
  bodyFatPct?: number | null;
  muscleMassKg?: number | null;
}

export interface IntelligenceWorkoutInput {
  localDateKey: string;
  title: string;
  type: string;
  durationMin: number;
  caloriesBurned: number;
  intensity: string;
}

export interface IntelligenceSleepInput {
  localDateKey: string;
  durationHours: number;
  score: number | null;
}

export interface IntelligenceDataSnapshot {
  dateKey: string;
  profile: IntelligenceProfileInput | null;
  meals: IntelligenceMealInput[];
  hydrations: IntelligenceHydrationInput[];
  weights: IntelligenceWeightInput[];
  workouts: IntelligenceWorkoutInput[];
  sleeps: IntelligenceSleepInput[];
}

export interface NutritionDailyAnalysis {
  available: boolean;
  mealsLogged: number;
  caloriesConsumed: number;
  calorieTarget: number | null;
  calorieDelta: number | null;
  proteinGrams: number;
  proteinTarget: number | null;
  proteinRemainingGrams: number | null;
  proteinPct: number | null;
  carbsGrams: number;
  carbsTarget: number | null;
  fatGrams: number;
  fatTarget: number | null;
  fiberGrams: number;
  mealDistribution: Record<string, number>;
  loggedDaysInWindow: number;
  insights: HealthInsightCandidate[];
}

export interface HydrationDailyAnalysis {
  available: boolean;
  waterMlToday: number;
  targetMl: number | null;
  completionPct: number | null;
  entriesToday: number;
  remainingMl: number | null;
  daysLoggedLast7: number;
  daysMetTargetLast7: number;
  insights: HealthInsightCandidate[];
}

export interface WeightAnalysis {
  available: boolean;
  latestWeightKg: number | null;
  latestDateKey: string | null;
  previousWeightKg: number | null;
  previousDateKey: string | null;
  deltaKg: number | null;
  weeklyDeltaKg: number | null;
  targetWeightKg: number | null;
  remainingToTargetKg: number | null;
  entriesCount: number;
  sufficientForTrend: boolean;
  insights: HealthInsightCandidate[];
}

export interface ActivityAnalysis {
  available: boolean;
  workoutsToday: number;
  minutesToday: number;
  workoutsLast7Days: number;
  minutesLast7Days: number;
  caloriesBurnedLast7Days: number;
  activeDaysLast7: number;
  typesBreakdown: Record<string, number>;
  stepsAvailable: false;
  insights: HealthInsightCandidate[];
}

export interface SleepAnalysis {
  available: boolean;
  latestDurationHours: number | null;
  latestScore: number | null;
  latestDateKey: string | null;
  targetHours: number | null;
  avgDurationLast7Days: number | null;
  avgScoreLast7Days: number | null;
  daysLoggedLast7: number;
  insights: HealthInsightCandidate[];
}

export interface DailyIntelligenceSummary {
  dateKey: string;
  generatedAt: string;
  dataAvailability: {
    profile: boolean;
    nutrition: boolean;
    hydration: boolean;
    weight: boolean;
    activity: boolean;
    sleep: boolean;
    steps: false;
  };
  nutrition: NutritionDailyAnalysis;
  hydration: HydrationDailyAnalysis;
  weight: WeightAnalysis;
  activity: ActivityAnalysis;
  sleep: SleepAnalysis;
  wins: string[];
  areasToImprove: string[];
  topInsights: HealthInsightCandidate[];
  nextBestActions: HealthInsightCandidate[];
  dataGaps: string[];
}

export interface WeeklyPeriodMetrics {
  startDateKey: string;
  endDateKey: string;
  nutritionDaysLogged: number;
  avgDailyCalories: number | null;
  avgDailyProteinGrams: number | null;
  proteinTargetHitDays: number;
  hydrationDaysLogged: number;
  avgDailyWaterMl: number | null;
  hydrationTargetHitDays: number;
  workoutsCount: number;
  totalWorkoutMinutes: number;
  sleepDaysLogged: number;
  avgSleepHours: number | null;
  weightStartKg: number | null;
  weightEndKg: number | null;
  weightDeltaKg: number | null;
}

export interface WeeklyChartDay {
  dateKey: string;
  label: string;
  calories: number | null;
  protein: number | null;
  waterMl: number | null;
  workoutMinutes: number | null;
  sleepHours: number | null;
  weightKg: number | null;
}

export interface WeeklyHealthReport {
  weekStartKey: string;
  weekEndKey: string;
  previousWeekStartKey: string;
  previousWeekEndKey: string;
  generatedAt: string;
  currentPeriod: WeeklyPeriodMetrics;
  previousPeriod: WeeklyPeriodMetrics;
  comparisons: {
    caloriesPctChange: number | null;
    proteinPctChange: number | null;
    waterPctChange: number | null;
    workoutMinutesPctChange: number | null;
    sleepHoursDelta: number | null;
  };
  dailySeries: WeeklyChartDay[];
  achievements: string[];
  areasNeedingAttention: string[];
  recommendations: HealthInsightCandidate[];
  dataGaps: string[];
}

export interface AIInsightExplanation {
  overview: string;
  highlights: Array<{
    insightId: string;
    explanation: string;
    actionTip: string;
  }>;
  source: "groq" | "deterministic-fallback";
  model?: string;
  fallbackReason?: string;
  generatedAt: string;
}

export interface DailyBriefingResponse {
  summary: DailyIntelligenceSummary;
  aiExplanation: AIInsightExplanation;
  cached: boolean;
}
