import type { MealType } from "../../nutrition/types/nutrition-types";
import { normalizeText, shiftLocalDateKey } from "../../nutrition/services/nutrition-calculator";
import type { UserHealthProfile } from "../../profile/types";
import { RECIPE_CATALOG } from "../data/recipe-catalog";
import {
  MEAL_CALORIE_SHARE,
  type MealPlanGeneratorSettings,
  type MealPlanRecord,
  type PlannedMealRecord,
  type RecipeDefinition,
  type ResolvedRecipeNutrition,
} from "../types/meal-planner-types";
import { resolveRecipeNutrition } from "./recipe-calculator";

export interface CompatibleRecipe {
  recipe: RecipeDefinition;
  nutrition: ResolvedRecipeNutrition;
  score: number;
}

export function isRecipeCompatible(
  recipe: RecipeDefinition,
  nutrition: ResolvedRecipeNutrition,
  options: {
    foodPreference: MealPlanGeneratorSettings["foodPreference"];
    excludeEggs: boolean;
    allergies: string[];
    dislikedFoods: string[];
  }
): boolean {
  if (nutrition.missingFoodIds.length > 0) return false;

  // Strict dietary compatibility
  if (options.foodPreference === "vegan" && !nutrition.dietaryTags.includes("vegan")) {
    return false;
  }
  if (
    options.foodPreference === "vegetarian" &&
    (nutrition.dietaryTags.includes("non_vegetarian") ||
      (nutrition.dietaryTags.includes("eggetarian") && options.excludeEggs))
  ) {
    return false;
  }
  if (
    options.excludeEggs &&
    (nutrition.allergens.some((a) => normalizeText(a).includes("egg")) ||
      nutrition.dietaryTags.includes("eggetarian"))
  ) {
    return false;
  }

  // Strict allergen exclusion
  for (const userAllergen of options.allergies) {
    const na = normalizeText(userAllergen);
    if (!na) continue;
    const hit = nutrition.allergens.some((a) => {
      const ra = normalizeText(a);
      return ra.includes(na) || na.includes(ra);
    });
    if (hit) return false;
  }

  // Disliked ingredient exclusion
  const searchSpace = normalizeText(
    `${recipe.name} ${recipe.ingredients.map((i) => i.label).join(" ")}`
  );
  for (const disliked of options.dislikedFoods) {
    const nd = normalizeText(disliked);
    if (nd.length >= 2 && searchSpace.includes(nd)) return false;
  }

  return true;
}

function makePlanId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Deterministic personalized meal plan generator.
 * Uses the user's actual calorie/protein targets, dietary preferences,
 * allergies, disliked foods, cuisines, budget, and cooking-time limits.
 */
export function generatePersonalizedMealPlan(params: {
  startDateKey: string;
  settings: MealPlanGeneratorSettings;
  profile: UserHealthProfile | null;
  targetCalories?: number;
  targetProtein?: number;
  nowIso?: string;
}): MealPlanRecord {
  const { startDateKey, settings, profile } = params;
  const nowIso = params.nowIso ?? new Date().toISOString();

  const dailyCalories =
    params.targetCalories ?? profile?.calculatedTargets.targetCalories ?? 2000;
  const dailyProtein =
    params.targetProtein ?? profile?.calculatedTargets.proteinGrams ?? 110;

  const allergies = profile?.dietary.allergies ?? [];
  const dislikedFoods = profile?.dietary.dislikedFoods ?? [];
  const preferredCuisines = settings.preferredCuisines.map(normalizeText);

  const mealTypes: MealType[] =
    settings.mealsPerDay === 3
      ? ["breakfast", "lunch", "dinner"]
      : ["breakfast", "lunch", "snack", "dinner"];

  const meals: PlannedMealRecord[] = [];
  const lastPickedByType: Partial<Record<MealType, string>> = {};

  for (let dayIdx = 0; dayIdx < settings.durationDays; dayIdx++) {
    const dateKey = shiftLocalDateKey(startDateKey, dayIdx);

    for (const mealType of mealTypes) {
      const share = MEAL_CALORIE_SHARE[mealType];
      const targetMealCal = dailyCalories * share;
      const targetMealPro = dailyProtein * share;

      const candidates: CompatibleRecipe[] = [];

      for (const recipe of RECIPE_CATALOG) {
        if (recipe.mealType !== mealType) continue;
        const nutrition = resolveRecipeNutrition(recipe, 1);

        if (
          !isRecipeCompatible(recipe, nutrition, {
            foodPreference: settings.foodPreference,
            excludeEggs: settings.excludeEggs,
            allergies,
            dislikedFoods,
          })
        ) {
          continue;
        }

        const totalTime = recipe.prepMinutes + recipe.cookMinutes;
        let score = 100;

        // Proximity to target calories and protein
        score -= Math.abs(nutrition.calories - targetMealCal) * 0.08;
        score += Math.min(25, (nutrition.protein / Math.max(1, targetMealPro)) * 18);

        if (preferredCuisines.includes(normalizeText(recipe.cuisine))) score += 16;
        if (totalTime <= settings.maxCookMinutes) score += 12;
        if (recipe.budgetTier === settings.budget) score += 8;
        if (!settings.allowRepetition && lastPickedByType[mealType] === recipe.id) {
          score -= 60;
        }

        candidates.push({ recipe, nutrition, score });
      }

      if (candidates.length === 0) continue;

      // Rotate softly across days to keep weekly plan varied
      candidates.sort((a, b) => b.score - a.score);
      const pickIndex =
        !settings.allowRepetition && candidates.length > 1
          ? dayIdx % Math.min(candidates.length, 4)
          : 0;
      const chosen = candidates[pickIndex];
      lastPickedByType[mealType] = chosen.recipe.id;

      // Scale servings gently within 0.75–1.5 to align closer to user target
      const rawScale = targetMealCal / Math.max(100, chosen.nutrition.calories);
      const servings = Number(Math.min(1.5, Math.max(0.75, Math.round(rawScale * 4) / 4)).toFixed(2));
      const scaledNutrition = resolveRecipeNutrition(chosen.recipe, servings);

      meals.push({
        id: makePlanId("pm"),
        dateKey,
        mealType,
        recipeId: chosen.recipe.id,
        title: chosen.recipe.name,
        servings,
        isPrepared: false,
        loggedMealId: null,
        nutrition: scaledNutrition,
        thumbnail: chosen.recipe.thumbnail,
      });
    }
  }

  return {
    id: makePlanId("plan"),
    name: `${settings.durationDays}-Day Personalized Plan`,
    startDateKey,
    durationDays: settings.durationDays,
    meals,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function findSwapAlternatives(
  currentMeal: PlannedMealRecord,
  profile: UserHealthProfile | null
): Array<{ recipe: RecipeDefinition; nutrition: ResolvedRecipeNutrition }> {
  const foodPreference = profile?.dietary.foodPreference ?? "vegetarian";
  const excludeEggs = profile?.dietary.eggsPreference === "no_eggs";
  const allergies = profile?.dietary.allergies ?? [];
  const dislikedFoods = profile?.dietary.dislikedFoods ?? [];

  return RECIPE_CATALOG.filter(
    (r) => r.mealType === currentMeal.mealType && r.id !== currentMeal.recipeId
  )
    .map((recipe) => ({
      recipe,
      nutrition: resolveRecipeNutrition(recipe, currentMeal.servings),
    }))
    .filter(({ recipe, nutrition }) =>
      isRecipeCompatible(recipe, nutrition, {
        foodPreference,
        excludeEggs,
        allergies,
        dislikedFoods,
      })
    )
    .sort(
      (a, b) =>
        Math.abs(a.nutrition.calories - currentMeal.nutrition.calories) -
        Math.abs(b.nutrition.calories - currentMeal.nutrition.calories)
    );
}
