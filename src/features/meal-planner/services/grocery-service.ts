import { normalizeText } from "../../nutrition/services/nutrition-calculator";
import { RECIPE_CATALOG } from "../data/recipe-catalog";
import type { GroceryItemRecord, MealPlanRecord } from "../types/meal-planner-types";

const recipeMap = new Map(RECIPE_CATALOG.map((r) => [r.id, r]));

/**
 * Aggregates ingredients across every planned meal in a plan.
 * Strictly separates incompatible units by keying on `${normalizedName}::${unit}`
 * (never adding `ml` and `g` together).
 */
export function generateGroceryList(
  plan: MealPlanRecord,
  existingPurchasedKeys: Set<string> = new Set()
): GroceryItemRecord[] {
  const bucket = new Map<string, GroceryItemRecord>();

  for (const meal of plan.meals) {
    const recipe = recipeMap.get(meal.recipeId);
    if (!recipe) continue;
    const scale = meal.servings / Math.max(1, recipe.baseServings);

    for (const ing of recipe.ingredients) {
      const key = `${normalizeText(ing.label)}::${ing.unit}`;
      const existing = bucket.get(key);
      const qty = ing.quantityGrams * scale;
      const cost = ing.estimatedCostInr * scale;

      if (existing) {
        existing.quantity += qty;
        existing.estimatedCostInr += cost;
      } else {
        bucket.set(key, {
          id: `groc-${key.replace(/[^a-z0-9]+/g, "-")}`,
          name: ing.label,
          quantity: qty,
          unit: ing.unit,
          category: ing.groceryCategory,
          estimatedCostInr: cost,
          isPurchased: existingPurchasedKeys.has(key),
          isCustom: false,
        });
      }
    }
  }

  return Array.from(bucket.values())
    .map((item) => ({
      ...item,
      quantity: Math.round(item.quantity),
      estimatedCostInr: Math.round(item.estimatedCostInr),
    }))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}

export function formatGroceryListText(items: GroceryItemRecord[]): string {
  const byCategory = new Map<string, GroceryItemRecord[]>();
  for (const item of items) {
    const arr = byCategory.get(item.category) ?? [];
    arr.push(item);
    byCategory.set(item.category, arr);
  }

  const lines: string[] = ["FitOS Grocery List"];
  for (const [cat, list] of byCategory.entries()) {
    lines.push("", `${cat}:`);
    for (const item of list) {
      const check = item.isPurchased ? "[x]" : "[ ]";
      lines.push(`${check} ${item.name} — ${item.quantity} ${item.unit}`);
    }
  }
  return lines.join("\n");
}
