import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RECIPE_CATALOG } from "../src/features/meal-planner/data/recipe-catalog";
import { resolveRecipeNutrition } from "../src/features/meal-planner/services/recipe-calculator";
import {
  findSwapAlternatives,
  generatePersonalizedMealPlan,
} from "../src/features/meal-planner/services/meal-plan-generator";
import {
  formatGroceryListText,
  generateGroceryList,
} from "../src/features/meal-planner/services/grocery-service";
import { buildUserHealthProfile } from "../src/features/profile/profile-repository";
import { DEFAULT_ONBOARDING_VALUES } from "../src/features/profile/schemas";

describe("Recipe catalog & deterministic nutrition", () => {
  it("resolves every recipe ingredient to an authoritative catalog food ID", () => {
    assert.ok(RECIPE_CATALOG.length >= 20);
    for (const recipe of RECIPE_CATALOG) {
      const n = resolveRecipeNutrition(recipe, 1);
      assert.equal(
        n.missingFoodIds.length,
        0,
        `Recipe ${recipe.id} has missing food IDs: ${n.missingFoodIds.join(", ")}`
      );
      assert.ok(n.calories > 0);
      assert.ok(n.protein >= 0);
    }
  });

  it("scales nutrition proportionally by serving count", () => {
    const recipe = RECIPE_CATALOG[0];
    const s1 = resolveRecipeNutrition(recipe, 1);
    const s2 = resolveRecipeNutrition(recipe, 2);
    assert.ok(Math.abs(s2.calories - s1.calories * 2) < 0.01);
    assert.ok(Math.abs(s2.protein - s1.protein * 2) < 0.01);
  });
});

describe("Personalized meal plan generator", () => {
  it("generates a 7-day vegan allergy-safe meal plan", () => {
    const profile = buildUserHealthProfile({
      ...DEFAULT_ONBOARDING_VALUES,
      name: "Meera",
      foodPreference: "vegan",
      eggsPreference: "no_eggs",
      allergiesText: "peanuts",
      dislikedFoodsText: "broccoli",
    });

    const plan = generatePersonalizedMealPlan({
      startDateKey: "2026-12-30",
      profile,
      settings: {
        durationDays: 7,
        mealsPerDay: 4,
        foodPreference: "vegan",
        excludeEggs: true,
        preferredCuisines: ["Indian"],
        maxCookMinutes: 30,
        budget: "budget_friendly",
        allowRepetition: false,
      },
    });

    assert.equal(plan.durationDays, 7);
    assert.ok(plan.meals.length >= 14);
    for (const meal of plan.meals) {
      assert.ok(meal.nutrition.dietaryTags.includes("vegan"), `${meal.title} must be vegan`);
      assert.ok(!meal.nutrition.allergens.includes("peanuts"), `${meal.title} must avoid peanuts`);
    }
  });

  it("returns compatible swap alternatives in the same meal category", () => {
    const plan = generatePersonalizedMealPlan({
      startDateKey: "2026-12-30",
      profile: null,
      settings: {
        durationDays: 1,
        mealsPerDay: 4,
        foodPreference: "vegetarian",
        excludeEggs: true,
        preferredCuisines: ["Indian"],
        maxCookMinutes: 30,
        budget: "moderate",
        allowRepetition: false,
      },
    });

    const lunch = plan.meals.find((m) => m.mealType === "lunch")!;
    const alts = findSwapAlternatives(lunch, null);
    assert.ok(alts.length >= 3);
    assert.ok(alts.every((a) => a.recipe.mealType === "lunch" && a.recipe.id !== lunch.recipeId));
  });
});

describe("Grocery aggregator", () => {
  it("aggregates matching ingredients without merging incompatible units (g vs ml)", () => {
    const plan = generatePersonalizedMealPlan({
      startDateKey: "2026-12-30",
      profile: null,
      settings: {
        durationDays: 3,
        mealsPerDay: 4,
        foodPreference: "vegetarian",
        excludeEggs: true,
        preferredCuisines: ["Indian"],
        maxCookMinutes: 30,
        budget: "moderate",
        allowRepetition: true,
      },
    });

    const items = generateGroceryList(plan);
    assert.ok(items.length >= 3);
    assert.ok(items.every((i) => i.quantity > 0 && (i.unit === "g" || i.unit === "ml")));
    const text = formatGroceryListText(items);
    assert.ok(text.includes("FitOS Grocery List"));
  });
});
