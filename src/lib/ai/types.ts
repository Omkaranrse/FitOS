export type AIChatRole = "user" | "assistant";

export interface AIChatMessageInput {
  role: AIChatRole;
  content: string;
}

export interface AIUsageMetrics {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
}

export interface AIProviderResponse {
  content: string;
  model: string;
  provider: string;
  usage?: AIUsageMetrics;
}

export interface AIProvider {
  readonly name: string;
  generateResponse(params: {
    systemPrompt: string;
    messages: AIChatMessageInput[];
    timeoutMs?: number;
  }): Promise<AIProviderResponse>;
}

export class AIProviderConfigError extends Error {
  readonly code: "NOT_CONFIGURED" | "INVALID_CONFIG" | "TIMEOUT" | "UPSTREAM_ERROR";
  readonly status: number;

  constructor(
    message: string,
    code: AIProviderConfigError["code"],
    status = 503
  ) {
    super(message);
    this.name = "AIProviderConfigError";
    this.code = code;
    this.status = status;
  }
}

export interface HealthContext {
  dateKey: string;
  generatedAt: string;
  profile: {
    age?: number;
    heightCm?: number;
    weightKg?: number;
    targetWeightKg?: number;
    primaryGoal?: string;
    activityLevel?: string;
    foodPreference?: string;
    eggsPreference?: string;
    allergies?: string[];
    dietaryRestrictions?: string[];
    cuisinePreferences?: string[];
    schedule?: string;
  } | null;
  targets: {
    calories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
    waterMl: number;
    dailySteps: number;
    sleepHours: number;
  } | null;
  nutrition: {
    mealsLoggedToday: number;
    caloriesToday: number;
    proteinToday: number;
    carbsToday: number;
    fatToday: number;
    fiberToday: number;
    recentMealNames: string[];
    weeklyAvgCalories: number | null;
  } | null;
  hydration: {
    waterMlToday: number;
    entriesToday: number;
  } | null;
  body: {
    latestWeightKg: number;
    previousWeightKg: number | null;
    deltaKg: number | null;
    latestDateKey: string;
  } | null;
  activity: {
    workoutsLast7Days: number;
    minutesLast7Days: number;
    recentTitles: string[];
  } | null;
  sleep: {
    latestDurationHours: number;
    latestScore: number;
    avgDurationLast7Days: number;
  } | null;
  mealPlan: {
    name: string;
    durationDays: number;
    plannedMealsCount: number;
    preparedCount: number;
    groceryPurchasedCount: number;
    groceryTotalCount: number;
  } | null;
  availableSections: string[];
  missingSections: string[];
}
