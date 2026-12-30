import { formatApiErrorMessage } from "./sync-status";
import type { OnboardingFormData } from "@/features/profile/types";
import type { MealLogEntry, MealType, ServingUnit } from "@/features/nutrition/types/nutrition-types";
import type { CustomFoodFormValues } from "@/features/nutrition/schemas/nutrition-schemas";

export class CloudSyncError extends Error {
  readonly status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = "CloudSyncError";
    this.status = status;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    throw new CloudSyncError("No internet connection. Changes were not synced.", 0);
  }

  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    const message = formatApiErrorMessage(
      res.status,
      payload.error ?? "Unable to sync with the server."
    );
    throw new CloudSyncError(message, res.status);
  }

  return payload;
}

export interface CloudMealApiRecord {
  id: string;
  mealType: MealType;
  localDateKey: string;
  loggedAt: string;
  notes?: string | null;
  items: Array<{
    id: string;
    foodId: string | null;
    customFoodId: string | null;
    foodNameSnapshot: string;
    quantity: number | string;
    quantityUnit: ServingUnit;
    quantityInGrams: number | string;
    servingLabel?: string | null;
    calories: number | string;
    protein: number | string;
    carbohydrates: number | string;
    fat: number | string;
    fiber: number | string;
    sugar: number | string;
    isCustomFoodSnapshot: boolean;
    isVerifiedSnapshot: boolean;
  }>;
}

export function mapCloudMealsToEntries(meals: CloudMealApiRecord[]): MealLogEntry[] {
  const entries: MealLogEntry[] = [];
  for (const meal of meals) {
    const dt = new Date(meal.loggedAt);
    const timeLabel = Number.isNaN(dt.getTime())
      ? "12:00"
      : `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;

    for (const item of meal.items) {
      entries.push({
        id: meal.id,
        foodId: item.foodId ?? item.customFoodId,
        foodNameSnapshot: item.foodNameSnapshot,
        mealType: meal.mealType,
        dateKey: meal.localDateKey,
        quantity: Number(item.quantity),
        quantityUnit: item.quantityUnit,
        quantityInGrams: Number(item.quantityInGrams),
        servingLabel: item.servingLabel ?? undefined,
        calories: Number(item.calories),
        protein: Number(item.protein),
        carbohydrates: Number(item.carbohydrates),
        fat: Number(item.fat),
        fiber: Number(item.fiber),
        sugar: Number(item.sugar),
        isCustomFoodSnapshot: item.isCustomFoodSnapshot,
        isVerifiedSnapshot: item.isVerifiedSnapshot,
        loggedAt: meal.loggedAt,
        timeLabel,
        notes: meal.notes ?? undefined,
      });
    }
  }
  return entries;
}

export async function fetchCloudSnapshot() {
  const [profileRes, mealsRes, customFoodsRes, prefsRes, trackingRes] = await Promise.all([
    requestJson<{ profile: Record<string, unknown> | null }>("/api/profile"),
    requestJson<{ meals: CloudMealApiRecord[] }>("/api/meals"),
    requestJson<{ foods: Array<Record<string, unknown>> }>("/api/foods/custom"),
    requestJson<{
      preferences: { favoriteFoodIds: string[]; recentSearches: string[] };
    }>("/api/preferences"),
    requestJson<{
      weights: Array<Record<string, unknown>>;
      hydrations: Array<Record<string, unknown>>;
      workouts: Array<Record<string, unknown>>;
      sleeps: Array<Record<string, unknown>>;
    }>("/api/tracking"),
  ]);

  return {
    profile: profileRes.profile,
    meals: mealsRes.meals,
    customFoods: customFoodsRes.foods,
    preferences: prefsRes.preferences,
    tracking: trackingRes,
  };
}

export async function saveCloudProfile(form: OnboardingFormData) {
  return requestJson<{ profile: Record<string, unknown> }>("/api/profile", {
    method: "POST",
    body: JSON.stringify(form),
  });
}

export async function createCloudMeal(input: {
  mealType: MealType;
  localDateKey: string;
  notes?: string;
  items: Array<{
    foodId?: string;
    customFoodId?: string;
    quantity: number;
    quantityUnit: ServingUnit;
    quantityInGrams: number;
    servingLabel?: string;
  }>;
}) {
  return requestJson<{ meal: CloudMealApiRecord }>("/api/meals", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function deleteCloudMeal(id: string) {
  return requestJson<{ deleted: boolean }>(`/api/meals/${id}`, { method: "DELETE" });
}

export async function saveCloudCustomFood(values: CustomFoodFormValues, existingId?: string) {
  return requestJson<{ food: Record<string, unknown> }>(
    existingId ? `/api/foods/custom/${existingId}` : "/api/foods/custom",
    {
      method: existingId ? "PATCH" : "POST",
      body: JSON.stringify(values),
    }
  );
}

export async function deleteCloudCustomFood(id: string) {
  return requestJson<{ deleted: boolean }>(`/api/foods/custom/${id}`, {
    method: "DELETE",
  });
}

export async function createCloudTracking(payload: Record<string, unknown>) {
  return requestJson<{ record: Record<string, unknown> }>("/api/tracking", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateCloudTracking(id: string, payload: Record<string, unknown>) {
  return requestJson<{ record: Record<string, unknown> }>(`/api/tracking/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteCloudTracking(
  id: string,
  kind: "weight" | "hydration" | "workout" | "sleep"
) {
  return requestJson<{ deleted: boolean }>(`/api/tracking/${id}?kind=${kind}`, {
    method: "DELETE",
  });
}

export async function saveCloudPreferences(prefs: {
  favoriteFoodIds?: string[];
  recentSearches?: string[];
}) {
  return requestJson<{ preferences: Record<string, unknown> }>("/api/preferences", {
    method: "PATCH",
    body: JSON.stringify(prefs),
  });
}

// ============================================================================
// Meal Planner & Grocery Cloud Client (Milestone 7.6)
// ============================================================================

export interface CloudPlannedMealRecord {
  id: string;
  mealPlanId: string;
  dateKey: string;
  mealType: MealType;
  recipeId: string;
  title: string;
  servings: number | string;
  isPrepared: boolean;
  loggedMealId: string | null;
  calories: number | string;
  protein: number | string;
  carbs: number | string;
  fat: number | string;
}

export interface CloudGroceryItemRecord {
  id: string;
  groceryListId: string;
  name: string;
  quantity: number | string;
  unit: "g" | "ml" | "unit";
  category: string;
  isPurchased: boolean;
  estimatedCostInr: number | string;
}

export interface CloudGroceryListRecord {
  id: string;
  mealPlanId: string;
  items: CloudGroceryItemRecord[];
}

export interface CloudMealPlanRecord {
  id: string;
  name: string;
  startDateKey: string;
  durationDays: 1 | 3 | 7;
  plannedMeals: CloudPlannedMealRecord[];
  groceryList: CloudGroceryListRecord | null;
  createdAt: string;
  updatedAt: string;
}

export async function fetchCloudMealPlans() {
  return requestJson<{ plans: CloudMealPlanRecord[] }>("/api/meal-plans");
}

export async function createCloudMealPlan(payload: {
  name: string;
  startDateKey: string;
  durationDays: 1 | 3 | 7;
  meals: Array<{
    dateKey: string;
    mealType: MealType;
    recipeId: string;
    servings: number;
    isPrepared?: boolean;
  }>;
}) {
  return requestJson<{ plan: CloudMealPlanRecord }>("/api/meal-plans", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateCloudPlannedMeal(
  id: string,
  payload: { recipeId?: string; servings?: number; isPrepared?: boolean }
) {
  return requestJson<{ meal: CloudPlannedMealRecord }>(`/api/planned-meals/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteCloudPlannedMeal(id: string) {
  return requestJson<{ deleted: boolean }>(`/api/planned-meals/${id}`, {
    method: "DELETE",
  });
}

export async function logCloudPlannedMeal(id: string) {
  return requestJson<{
    alreadyLogged: boolean;
    mealLog: CloudMealApiRecord;
    plannedMeal: CloudPlannedMealRecord;
  }>(`/api/planned-meals/${id}/log`, {
    method: "POST",
  });
}

export async function generateCloudGroceryList(mealPlanId: string) {
  return requestJson<{ groceryList: CloudGroceryListRecord }>("/api/grocery-lists", {
    method: "POST",
    body: JSON.stringify({ mealPlanId }),
  });
}

export async function addCloudGroceryItem(
  groceryListId: string,
  payload: {
    name: string;
    quantity: number;
    unit: "g" | "ml" | "unit";
    category?: string;
    estimatedCostInr?: number;
  }
) {
  return requestJson<{ item: CloudGroceryItemRecord }>(
    `/api/grocery-lists/${groceryListId}/items`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function updateCloudGroceryItem(
  id: string,
  payload: {
    name?: string;
    quantity?: number;
    unit?: "g" | "ml" | "unit";
    category?: string;
    isPurchased?: boolean;
  }
) {
  return requestJson<{ item: CloudGroceryItemRecord }>(`/api/grocery-items/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteCloudGroceryItem(id: string) {
  return requestJson<{ deleted: boolean }>(`/api/grocery-items/${id}`, {
    method: "DELETE",
  });
}
