import { STATIC_FOOD_CATALOG } from "../../nutrition/data/food-catalog";
import { calculateNutritionForGrams } from "../../nutrition/services/nutrition-calculator";
import type { DietaryTag, FoodRecord } from "../../nutrition/types/nutrition-types";
import type { RecipeDefinition, ResolvedRecipeNutrition } from "../types/meal-planner-types";

const catalogMap = new Map<string, FoodRecord>(
  STATIC_FOOD_CATALOG.map((f) => [f.id, f])
);

/**
 * Deterministic recipe nutrition calculator.
 * Sums every ingredient using the exact `calculateNutritionForGrams` service
 * from authoritative catalog records, scaled by `servings / baseServings`.
 * Never invents missing food nutrition.
 */
export function resolveRecipeNutrition(
  recipe: RecipeDefinition,
  servings = recipe.baseServings,
  foodLookup: Map<string, FoodRecord> = catalogMap
): ResolvedRecipeNutrition {
  const safeServings = Math.max(0.25, servings);
  const scale = safeServings / Math.max(1, recipe.baseServings);

  let calories = 0;
  let protein = 0;
  let carbohydrates = 0;
  let fat = 0;
  let fiber = 0;
  let sugar = 0;
  let estimatedCostInr = 0;

  const missingFoodIds: string[] = [];
  const allergenSet = new Set<string>();
  let allVegan = true;
  let allVegetarian = true;
  let hasNonVeg = false;
  let hasEgg = false;
  let hasDairy = false;

  for (const ing of recipe.ingredients) {
    const food = foodLookup.get(ing.foodId);
    if (!food) {
      missingFoodIds.push(ing.foodId);
      continue;
    }

    const grams = ing.quantityGrams * scale;
    const calc = calculateNutritionForGrams(food, grams);

    calories += calc.calories;
    protein += calc.protein;
    carbohydrates += calc.carbohydrates;
    fat += calc.fat;
    fiber += calc.fiber;
    sugar += calc.sugar;
    estimatedCostInr += ing.estimatedCostInr * scale;

    for (const allergen of food.allergens) {
      allergenSet.add(allergen);
    }

    if (!food.dietaryTags.includes("vegan")) allVegan = false;
    if (!food.dietaryTags.includes("vegetarian") && !food.dietaryTags.includes("vegan")) {
      allVegetarian = false;
    }
    if (food.dietaryTags.includes("non_vegetarian")) hasNonVeg = true;
    if (food.dietaryTags.includes("eggetarian")) hasEgg = true;
    if (food.dietaryTags.includes("dairy")) hasDairy = true;
  }

  const dietaryTags: DietaryTag[] = [];
  if (allVegan && !hasNonVeg && !hasEgg && !hasDairy) {
    dietaryTags.push("vegan", "vegetarian");
  } else if (allVegetarian && !hasNonVeg && !hasEgg) {
    dietaryTags.push("vegetarian");
  } else if (hasEgg && !hasNonVeg) {
    dietaryTags.push("eggetarian");
  } else if (hasNonVeg) {
    dietaryTags.push("non_vegetarian");
  }
  if (hasDairy) dietaryTags.push("dairy");
  if (protein >= 18 * safeServings) dietaryTags.push("high_protein");

  return {
    calories,
    protein,
    carbohydrates,
    fat,
    fiber,
    sugar,
    estimatedCostInr: Math.round(estimatedCostInr),
    dietaryTags,
    allergens: Array.from(allergenSet),
    missingFoodIds,
  };
}
