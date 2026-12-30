import { NextResponse } from "next/server";
import { RECIPE_CATALOG } from "@/features/meal-planner/data/recipe-catalog";
import { resolveRecipeNutrition } from "@/features/meal-planner/services/recipe-calculator";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mealType = searchParams.get("mealType");

  const filtered = mealType
    ? RECIPE_CATALOG.filter((r) => r.mealType === mealType)
    : RECIPE_CATALOG;

  const recipes = filtered.map((recipe) => ({
    ...recipe,
    nutrition: resolveRecipeNutrition(recipe, recipe.baseServings),
  }));

  return NextResponse.json({
    source: "static_catalog_calculated_from_foods",
    count: recipes.length,
    recipes,
  });
}
