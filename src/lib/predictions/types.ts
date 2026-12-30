export type ConfidenceLevel =
  | "insufficient_data"
  | "low"
  | "moderate"
  | "higher";

export type ForecastHorizonDays = 7 | 30 | 90;

export interface PredictionMetadata {
  predictionType:
    | "weight"
    | "nutrition"
    | "hydration"
    | "habits"
    | "goals"
    | "scenario";
  dataPeriodDays: number;
  observationCount: number;
  method: string;
  horizonDays: ForecastHorizonDays | null;
  confidence: ConfidenceLevel;
  confidenceReason: string;
  limitations: string[];
  generatedAt: string;
}

export interface WeightHistoryPoint {
  dateKey: string;
  weightKg: number;
}

export interface WeightProjectionPoint {
  dateKey: string;
  label: string;
  projectedKg: number;
  lowKg: number;
  highKg: number;
}

export interface WeightForecast {
  available: boolean;
  latestWeightKg: number | null;
  targetWeightKg: number | null;
  slopeKgPerWeek: number | null;
  rSquared: number | null;
  residualStdKg: number | null;
  historical: WeightHistoryPoint[];
  projections: {
    d7: WeightProjectionPoint[];
    d30: WeightProjectionPoint[];
    d90: WeightProjectionPoint[];
  };
  horizonSummary: Record<
    "7d" | "30d" | "90d",
    { estimatedKg: number; lowKg: number; highKg: number } | null
  >;
  meta: PredictionMetadata;
}

export interface NutritionTrendForecast {
  available: boolean;
  daysLogged: number;
  windowDays: number;
  avgDailyCalories: number | null;
  avgDailyProteinGrams: number | null;
  avgDailyCarbsGrams: number | null;
  avgDailyFatGrams: number | null;
  calorieTarget: number | null;
  proteinTarget: number | null;
  proteinHitRatePct: number | null;
  loggingConsistencyPct: number;
  recurringGaps: string[];
  patternSummary: string;
  meta: PredictionMetadata;
}

export interface HydrationTrendForecast {
  available: boolean;
  daysLogged: number;
  windowDays: number;
  avgDailyWaterMl: number | null;
  targetMl: number | null;
  targetHitRatePct: number | null;
  loggingConsistencyPct: number;
  trendDeltaMl: number | null;
  patternSummary: string;
  meta: PredictionMetadata;
}

export interface HabitForecastItem {
  habitId: string;
  title: string;
  category: string;
  adherencePct: number | null;
  currentStreak: number;
  completedDaysLast7: number;
  scheduledDaysLast7: number;
  trajectoryNote: string;
}

export interface HabitForecast {
  available: boolean;
  activeHabitsCount: number;
  avgAdherencePct: number | null;
  items: HabitForecastItem[];
  summaryText: string;
  meta: PredictionMetadata;
}

export interface GoalProjectionItem {
  goalId: string;
  title: string;
  category: string;
  supported: boolean;
  currentValue: number | null;
  targetValue: number | null;
  unit: string | null;
  progressPct: number | null;
  trajectoryLabel: string;
  confidence: ConfidenceLevel;
  limitation: string;
}

export interface ScenarioInput {
  proteinTargetDaysPerWeek: number; // 0-7
  dailyCalorieDeltaKcal: number; // -500 to +500
  extraWorkoutsPerWeek: number; // 0-4
  hydrationTargetDaysPerWeek: number; // 0-7
  habitAdherenceBoostPct: number; // -20 to +40
}

export interface ScenarioComparisonRow {
  metric: string;
  baseline: string;
  hypothetical: string;
  deltaLabel: string;
  note: string;
}

export interface ScenarioResult {
  hypothetical: true;
  assumptions: string[];
  rows: ScenarioComparisonRow[];
  estimatedWeeklyEnergyShiftKcal: number;
  qualitativeNote: string;
  limitations: string[];
  generatedAt: string;
}

export interface PredictionInterpretation {
  overview: string;
  keyFindings: string[];
  opportunities: string[];
  cautions: string[];
  source: "groq" | "deterministic-fallback";
  model?: string;
  fallbackReason?: string;
  generatedAt: string;
}
