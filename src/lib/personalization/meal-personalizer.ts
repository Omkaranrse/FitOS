import { RECIPE_CATALOG } from "../../features/meal-planner/data/recipe-catalog";
import { resolveRecipeNutrition } from "../../features/meal-planner/services/recipe-calculator";
import type { MealSuggestion } from "./types";

/**
 * Recommends up to 3 real catalog recipes respecting dietary preference,
 * allergens, disliked foods, and remaining protein/calorie needs.
 * Uses only deterministic recipe-catalog nutrition — never invents macros.
 */
export function suggestPersonalizedMeals(params: {
  foodPreference?: string;
  allergies?: string[];
  dislikedFoods?: string[];
  proteinRemainingGrams: number | null;
  limit?: number;
}): MealSuggestion[] {
  const {
    foodPreference = "vegetarian",
    allergies = [],
    dislikedFoods = [],
    proteinRemainingGrams,
    limit = 3,
  } = params;

  const lowerAllergies = allergies.map((a) => a.toLowerCase());
  const lowerDislikes = dislikedFoods.map((d) => d.toLowerCase());

  const compatible = RECIPE_CATALOG.map((recipe) => ({
    recipe,
    nutrition: resolveRecipeNutrition(recipe, 1),
  })).filter(({ recipe, nutrition }) => {
    const tags = nutrition.dietaryTags.map((t) => t.toLowerCase());
    if (foodPreference === "vegan" && !tags.includes("vegan")) return false;
    if (
      foodPreference === "vegetarian" &&
      !tags.includes("vegetarian") &&
      !tags.includes("vegan")
    ) {
      return false;
    }

    const haystack = `${recipe.name} ${recipe.ingredients.map((i) => i.label).join(" ")} ${nutrition.allergens.join(" ")}`.toLowerCase();
    if (lowerAllergies.some((a) => a && haystack.includes(a))) return false;
    if (lowerDislikes.some((d) => d && haystack.includes(d))) return false;
    return true;
  });

  const enriched = compatible.map(({ recipe, nutrition }) => {
    const wantsProtein = proteinRemainingGrams !== null && proteinRemainingGrams >= 20;
    return {
      recipe,
      nutrition,
      score: wantsProtein
        ? nutrition.protein * 2 - Math.abs(nutrition.calories - 450) / 50
        : nutrition.protein,
    };
  });

  return enriched
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ recipe, nutrition }) => ({
      recipeId: recipe.id,
      title: recipe.name,
      mealType: recipe.mealType,
      cuisine: recipe.cuisine,
      prepMinutes: recipe.prepMinutes,
      calories: Math.round(nutrition.calories),
      protein: Math.round(nutrition.protein * 10) / 10,
      carbs: Math.round(nutrition.carbohydrates * 10) / 10,
      fat: Math.round(nutrition.fat * 10) / 10,
      fitReason:
        proteinRemainingGrams !== null && proteinRemainingGrams >= 20
          ? `Fits your ${foodPreference.replace("_", " ")} preference and adds ${Math.round(nutrition.protein)} g protein toward your remaining ${Math.round(proteinRemainingGrams)} g.`
          : `Matches your ${foodPreference.replace("_", " ")} preference (${recipe.prepMinutes} min prep).`,
    }));
}
