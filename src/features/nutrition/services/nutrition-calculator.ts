import type {
  CalculatedNutrition,
  DailyNutritionTotals,
  FoodRecord,
  MealLogEntry,
  ServingOption,
} from "../types/nutrition-types";

/**
 * Deterministic nutrition calculator.
 * All intermediate calculations preserve floating-point precision;
 * rounding happens strictly at display time via `roundForDisplay`.
 */
export function roundForDisplay(value: number, decimals = 1): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftLocalDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return getLocalDateKey(date);
}

export function formatLocalDateHeading(dateKey: string): string {
  const today = getLocalDateKey();
  if (dateKey === today) return "Today";
  if (dateKey === shiftLocalDateKey(today, -1)) return "Yesterday";
  if (dateKey === shiftLocalDateKey(today, 1)) return "Tomorrow";
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function resolveQuantityInGrams(
  quantity: number,
  servingOption: Pick<ServingOption, "gramsEquivalent">
): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new Error("Quantity cannot be negative.");
  }
  if (!Number.isFinite(servingOption.gramsEquivalent) || servingOption.gramsEquivalent <= 0) {
    throw new Error("Serving equivalent must be greater than zero.");
  }
  return quantity * servingOption.gramsEquivalent;
}

export function calculateNutrientAmount(per100g: number | undefined, quantityInGrams: number): number {
  if (!Number.isFinite(quantityInGrams) || quantityInGrams < 0) {
    throw new Error("Quantity cannot be negative.");
  }
  if (per100g === undefined || !Number.isFinite(per100g) || per100g <= 0 || quantityInGrams === 0) {
    return 0;
  }
  return (per100g * quantityInGrams) / 100;
}

export function calculateNutritionForGrams(
  food: Pick<
    FoodRecord,
    | "caloriesPer100g"
    | "proteinPer100g"
    | "carbsPer100g"
    | "fatPer100g"
    | "fiberPer100g"
    | "sugarPer100g"
  >,
  quantityInGrams: number
): CalculatedNutrition {
  if (!Number.isFinite(quantityInGrams) || quantityInGrams < 0) {
    throw new Error("Quantity in grams cannot be negative.");
  }

  return {
    quantityInGrams,
    calories: calculateNutrientAmount(food.caloriesPer100g, quantityInGrams),
    protein: calculateNutrientAmount(food.proteinPer100g, quantityInGrams),
    carbohydrates: calculateNutrientAmount(food.carbsPer100g, quantityInGrams),
    fat: calculateNutrientAmount(food.fatPer100g, quantityInGrams),
    fiber: calculateNutrientAmount(food.fiberPer100g, quantityInGrams),
    sugar: calculateNutrientAmount(food.sugarPer100g, quantityInGrams),
  };
}

export function calculateDailyNutritionTotals(entries: MealLogEntry[]): DailyNutritionTotals {
  return entries.reduce<DailyNutritionTotals>(
    (acc, entry) => ({
      calories: acc.calories + entry.calories,
      protein: acc.protein + entry.protein,
      carbohydrates: acc.carbohydrates + entry.carbohydrates,
      fat: acc.fat + entry.fat,
      fiber: acc.fiber + entry.fiber,
      sugar: acc.sugar + entry.sugar,
      entryCount: acc.entryCount + 1,
    }),
    {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      entryCount: 0,
    }
  );
}

/**
 * Scales an existing historical meal entry snapshot proportionally when the user
 * edits its quantity without depending on mutable catalog records.
 */
export function scaleMealEntrySnapshot(entry: MealLogEntry, newQuantityInGrams: number): MealLogEntry {
  if (!Number.isFinite(newQuantityInGrams) || newQuantityInGrams <= 0) {
    throw new Error("Updated quantity must be greater than zero.");
  }
  const ratio = newQuantityInGrams / Math.max(0.0001, entry.quantityInGrams);
  const quantityRatio = newQuantityInGrams / Math.max(0.0001, entry.quantityInGrams);

  return {
    ...entry,
    quantity: Number((entry.quantity * quantityRatio).toFixed(2)),
    quantityInGrams: newQuantityInGrams,
    calories: entry.calories * ratio,
    protein: entry.protein * ratio,
    carbohydrates: entry.carbohydrates * ratio,
    fat: entry.fat * ratio,
    fiber: entry.fiber * ratio,
    sugar: entry.sugar * ratio,
  };
}
