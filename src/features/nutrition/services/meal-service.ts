import type {
  DailyNutritionTotals,
  FoodRecord,
  MealLogEntry,
  MealType,
  ServingOption,
} from "../types/nutrition-types";
import type { CustomFoodFormValues } from "../schemas/nutrition-schemas";
import {
  calculateDailyNutritionTotals,
  calculateNutritionForGrams,
  getLocalDateKey,
  normalizeText,
  resolveQuantityInGrams,
  scaleMealEntrySnapshot,
} from "./nutrition-calculator";

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatTime(date = new Date()): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export interface CreateMealEntryInput {
  food: FoodRecord;
  mealType: MealType;
  servingOption: ServingOption;
  quantity: number;
  dateKey?: string;
  timeLabel?: string;
  notes?: string;
  now?: Date;
}

export function createMealLogEntry(input: CreateMealEntryInput): MealLogEntry {
  const now = input.now ?? new Date();
  const quantityInGrams = resolveQuantityInGrams(input.quantity, input.servingOption);
  if (quantityInGrams <= 0) {
    throw new Error("Meal quantity must be greater than zero.");
  }

  const calc = calculateNutritionForGrams(input.food, quantityInGrams);

  return {
    id: makeId("mlog"),
    foodId: input.food.id,
    foodNameSnapshot: input.food.name,
    foodCategorySnapshot: input.food.category,
    mealType: input.mealType,
    dateKey: input.dateKey ?? getLocalDateKey(now),
    quantity: input.quantity,
    quantityUnit: input.servingOption.unit,
    quantityInGrams: calc.quantityInGrams,
    servingLabel: input.servingOption.label,
    calories: calc.calories,
    protein: calc.protein,
    carbohydrates: calc.carbohydrates,
    fat: calc.fat,
    fiber: calc.fiber,
    sugar: calc.sugar,
    isCustomFoodSnapshot: input.food.isCustom,
    isVerifiedSnapshot: input.food.isVerified,
    loggedAt: now.toISOString(),
    timeLabel: input.timeLabel ?? formatTime(now),
    notes: input.notes?.trim() || undefined,
  };
}

export function updateMealEntryQuantity(
  entries: MealLogEntry[],
  entryId: string,
  newQuantityInGrams: number
): MealLogEntry[] {
  return entries.map((entry) =>
    entry.id === entryId ? scaleMealEntrySnapshot(entry, newQuantityInGrams) : entry
  );
}

export function deleteMealEntry(entries: MealLogEntry[], entryId: string): MealLogEntry[] {
  return entries.filter((entry) => entry.id !== entryId);
}

export function duplicateMealEntry(
  entries: MealLogEntry[],
  entryId: string,
  targetDateKey?: string,
  targetMealType?: MealType,
  now = new Date()
): MealLogEntry[] {
  const source = entries.find((e) => e.id === entryId);
  if (!source) return entries;
  const copy: MealLogEntry = {
    ...source,
    id: makeId("mlog"),
    dateKey: targetDateKey ?? getLocalDateKey(now),
    mealType: targetMealType ?? source.mealType,
    loggedAt: now.toISOString(),
    timeLabel: formatTime(now),
  };
  return [...entries, copy];
}

export function filterMealsByDate(entries: MealLogEntry[], dateKey: string): MealLogEntry[] {
  return entries.filter((entry) => entry.dateKey === dateKey);
}

export function groupMealsByType(entries: MealLogEntry[]): Record<MealType, MealLogEntry[]> {
  return {
    breakfast: entries.filter((e) => e.mealType === "breakfast"),
    lunch: entries.filter((e) => e.mealType === "lunch"),
    dinner: entries.filter((e) => e.mealType === "dinner"),
    snack: entries.filter((e) => e.mealType === "snack"),
  };
}

export function getDailyTotalsForDate(
  entries: MealLogEntry[],
  dateKey: string
): DailyNutritionTotals {
  return calculateDailyNutritionTotals(filterMealsByDate(entries, dateKey));
}

export function getRecentLoggedFoodIds(entries: MealLogEntry[], limit = 10): string[] {
  const seen = new Set<string>();
  const ordered = [...entries].sort((a, b) => b.loggedAt.localeCompare(a.loggedAt));
  const ids: string[] = [];
  for (const entry of ordered) {
    if (!entry.foodId || seen.has(entry.foodId)) continue;
    seen.add(entry.foodId);
    ids.push(entry.foodId);
    if (ids.length >= limit) break;
  }
  return ids;
}

export function buildCustomFoodRecord(
  values: CustomFoodFormValues,
  existingId?: string,
  nowIso = new Date().toISOString()
): FoodRecord {
  const scale = 100 / Math.max(0.01, values.servingSize);
  const allergens = values.allergensText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const id = existingId ?? makeId("custom-food");
  const dietaryTags: FoodRecord["dietaryTags"] = [values.dietaryType];
  if ((values.protein * scale) >= 12) {
    dietaryTags.push("high_protein");
  }

  return {
    id,
    name: values.name.trim(),
    normalizedName: normalizeText(values.name),
    aliases: [],
    category: values.category,
    cuisine: values.cuisine.trim(),
    description: values.description?.trim() || "User-created custom food entry.",
    prepState: "ready_to_eat",
    servingSize: values.servingSize,
    servingUnit: values.servingUnit,
    servingOptions: [
      {
        id: `${id}-srv-default`,
        label: `${values.servingSize} ${values.servingUnit}`,
        unit: values.servingUnit,
        gramsEquivalent: values.servingSize,
        isApproximate: false,
      },
      {
        id: `${id}-srv-100`,
        label: `100 ${values.servingUnit}`,
        unit: values.servingUnit,
        gramsEquivalent: 100,
        isApproximate: false,
      },
    ],
    caloriesPer100g: values.calories * scale,
    proteinPer100g: values.protein * scale,
    carbsPer100g: values.carbs * scale,
    fatPer100g: values.fat * scale,
    fiberPer100g: values.fiber !== undefined ? values.fiber * scale : undefined,
    sugarPer100g: values.sugar !== undefined ? values.sugar * scale : undefined,
    source: "User Provided",
    sourceReference: "Custom food entered by user (not verified)",
    isVerified: false,
    isCustom: true,
    dietaryTags,
    allergens,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function canDeleteCustomFood(foodId: string, entries: MealLogEntry[]): boolean {
  return !entries.some((e) => e.foodId === foodId);
}
