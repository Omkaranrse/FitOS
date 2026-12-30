import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { STATIC_FOOD_CATALOG } from "../src/features/nutrition/data/food-catalog";
import {
  calculateDailyNutritionTotals,
  calculateNutritionForGrams,
  roundForDisplay,
  shiftLocalDateKey,
} from "../src/features/nutrition/services/nutrition-calculator";
import {
  evaluateFoodConflicts,
  searchFoods,
} from "../src/features/nutrition/services/food-search-service";
import {
  buildCustomFoodRecord,
  canDeleteCustomFood,
  createMealLogEntry,
  deleteMealEntry,
  duplicateMealEntry,
  filterMealsByDate,
  updateMealEntryQuantity,
} from "../src/features/nutrition/services/meal-service";
import { buildUserHealthProfile } from "../src/features/profile/profile-repository";
import { DEFAULT_ONBOARDING_VALUES } from "../src/features/profile/schemas";

describe("Food Catalog integrity", () => {
  it("contains at least 100 unique foods with valid non-negative reference data", () => {
    assert.ok(
      STATIC_FOOD_CATALOG.length >= 100,
      `Expected >=100 foods, got ${STATIC_FOOD_CATALOG.length}`
    );
    const ids = new Set<string>();
    for (const food of STATIC_FOOD_CATALOG) {
      assert.ok(!ids.has(food.id), `Duplicate food id: ${food.id}`);
      ids.add(food.id);
      assert.ok(food.caloriesPer100g >= 0);
      assert.ok(food.proteinPer100g >= 0);
      assert.ok(food.carbsPer100g >= 0);
      assert.ok(food.fatPer100g >= 0);
      assert.equal(food.isVerified, false, "Reference estimates must not claim lab verification");
      assert.ok(food.servingOptions.length >= 1);
    }
  });
});

describe("Nutrition Calculator — deterministic math", () => {
  const paneer = STATIC_FOOD_CATALOG.find((f) => f.id === "pan-paneer-raw")!;

  it("calculates 100g, 50g, 150g, decimal, and zero quantities accurately", () => {
    const c100 = calculateNutritionForGrams(paneer, 100);
    assert.equal(roundForDisplay(c100.protein, 1), 18.3);
    assert.equal(roundForDisplay(c100.calories, 0), 265);

    const c50 = calculateNutritionForGrams(paneer, 50);
    assert.equal(roundForDisplay(c50.protein, 1), 9.2);

    const c150 = calculateNutritionForGrams(paneer, 150);
    assert.equal(roundForDisplay(c150.protein, 1), 27.5);
    assert.equal(roundForDisplay(c150.calories, 1), 397.5);

    const cDec = calculateNutritionForGrams(paneer, 37.5);
    assert.equal(roundForDisplay(cDec.calories, 2), 99.38);

    const cZero = calculateNutritionForGrams(paneer, 0);
    assert.equal(cZero.calories, 0);
    assert.equal(cZero.protein, 0);
  });

  it("rejects negative quantities", () => {
    assert.throws(() => calculateNutritionForGrams(paneer, -10));
  });

  it("handles missing optional fiber/sugar fields safely", () => {
    const result = calculateNutritionForGrams(
      { caloriesPer100g: 200, proteinPer100g: 20, carbsPer100g: 10, fatPer100g: 5 },
      150
    );
    assert.equal(result.protein, 30);
    assert.equal(result.fiber, 0);
    assert.equal(result.sugar, 0);
  });
});

describe("Food Search & Filtering", () => {
  it("finds paneer, roti/chapati aliases, and soya case-insensitively", () => {
    const paneerHits = searchFoods(STATIC_FOOD_CATALOG, { query: "PANEER" });
    assert.ok(paneerHits.length >= 4);
    assert.ok(
      paneerHits.every(
        (r) =>
          r.food.name.toLowerCase().includes("paneer") ||
          r.food.aliases.some((a) => a.toLowerCase().includes("paneer"))
      )
    );
    assert.ok(paneerHits[0].food.name.toLowerCase().includes("paneer"));

    const rotiHits = searchFoods(STATIC_FOOD_CATALOG, { query: "roti" });
    assert.ok(rotiHits.some((r) => r.food.id === "ind-chapati-wheat"));

    const soyaHits = searchFoods(STATIC_FOOD_CATALOG, { query: "soya" });
    assert.ok(soyaHits.some((r) => r.food.id === "soy-chunks-dry"));
    assert.ok(soyaHits.some((r) => r.food.id === "soy-chunks-cooked"));
  });

  it("filters accurately by category and dietary tags", () => {
    const dalHits = searchFoods(STATIC_FOOD_CATALOG, { category: "dal_and_legumes" });
    assert.ok(dalHits.length >= 10);
    assert.ok(dalHits.every((r) => r.food.category === "dal_and_legumes"));

    const veganHits = searchFoods(STATIC_FOOD_CATALOG, { dietaryFilter: "vegan" });
    assert.ok(veganHits.length > 40);
    assert.ok(veganHits.every((r) => r.food.dietaryTags.includes("vegan")));
  });
});

describe("Meal Logging & History", () => {
  const paneer = STATIC_FOOD_CATALOG.find((f) => f.id === "pan-paneer-raw")!;
  const roti = STATIC_FOOD_CATALOG.find((f) => f.id === "ind-chapati-wheat")!;

  it("creates, updates quantity, duplicates, filters by date, and deletes entries", () => {
    const day1 = "2026-12-29";
    const day2 = shiftLocalDateKey(day1, 1);

    const e1 = createMealLogEntry({
      food: paneer,
      mealType: "lunch",
      servingOption: paneer.servingOptions[1], // 100g
      quantity: 1,
      dateKey: day1,
    });
    const e2 = createMealLogEntry({
      food: roti,
      mealType: "lunch",
      servingOption: roti.servingOptions[2], // ~35g medium chapati
      quantity: 2,
      dateKey: day2,
    });

    let logs = [e1, e2];
    assert.equal(filterMealsByDate(logs, day1).length, 1);
    assert.equal(filterMealsByDate(logs, day2).length, 1);

    // Update paneer from 100g -> 150g
    logs = updateMealEntryQuantity(logs, e1.id, 150);
    const updated = logs.find((e) => e.id === e1.id)!;
    assert.equal(updated.quantityInGrams, 150);
    assert.equal(roundForDisplay(updated.protein, 1), 27.5);

    // Duplicate into day2
    logs = duplicateMealEntry(logs, e1.id, day2, "dinner");
    const day2Totals = calculateDailyNutritionTotals(filterMealsByDate(logs, day2));
    assert.equal(day2Totals.entryCount, 2);
    assert.ok(day2Totals.calories > 550);

    // Delete entry
    logs = deleteMealEntry(logs, e2.id);
    assert.equal(filterMealsByDate(logs, day2).length, 1);
  });

  it("preserves custom food historical snapshots and guards deletion", () => {
    const custom = buildCustomFoodRecord({
      name: "Test Oats Bowl",
      category: "snacks",
      cuisine: "Indian",
      servingSize: 100,
      servingUnit: "g",
      calories: 320,
      protein: 14,
      carbs: 48,
      fat: 8,
      allergensText: "dairy",
      dietaryType: "vegetarian",
    });

    assert.equal(custom.isCustom, true);
    assert.equal(custom.isVerified, false);

    const entry = createMealLogEntry({
      food: custom,
      mealType: "breakfast",
      servingOption: custom.servingOptions[0],
      quantity: 1,
      dateKey: "2026-12-30",
    });

    assert.equal(canDeleteCustomFood(custom.id, [entry]), false);
    assert.equal(canDeleteCustomFood(custom.id, []), true);
  });
});

describe("Personalization & non-blocking warnings", () => {
  it("flags vegan dairy conflicts, egg exclusions, allergens, and disliked foods without blocking", () => {
    const profile = buildUserHealthProfile({
      ...DEFAULT_ONBOARDING_VALUES,
      name: "Aarav",
      foodPreference: "vegan",
      eggsPreference: "no_eggs",
      allergiesText: "peanuts",
      dislikedFoodsText: "mushroom",
    });

    const paneer = STATIC_FOOD_CATALOG.find((f) => f.id === "pan-paneer-raw")!;
    const egg = STATIC_FOOD_CATALOG.find((f) => f.id === "int-whole-egg-boiled")!;
    const pb = STATIC_FOOD_CATALOG.find((f) => f.id === "nut-peanut-butter")!;
    const mush = STATIC_FOOD_CATALOG.find((f) => f.id === "veg-mushroom-cooked")!;

    assert.ok(evaluateFoodConflicts(paneer, profile).conflicts.some((c) => c.kind === "preference"));
    assert.ok(evaluateFoodConflicts(egg, profile).conflicts.some((c) => c.kind === "eggs" || c.kind === "preference"));
    assert.ok(evaluateFoodConflicts(pb, profile).conflicts.some((c) => c.kind === "allergen"));
    assert.equal(evaluateFoodConflicts(mush, profile).isDisliked, true);
  });
});
