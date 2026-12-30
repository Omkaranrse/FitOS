import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";
import { RECIPE_CATALOG } from "@/features/meal-planner/data/recipe-catalog";
import { calculateNutritionForGrams } from "@/features/nutrition/services/nutrition-calculator";

/**
 * Atomic, idempotent one-click logging of a PlannedMeal into MealLog + MealLogItems.
 * - Derives userId strictly from the verified Auth.js session.
 * - Verifies parent MealPlan ownership via assertRecordOwner().
 * - Uses Prisma $transaction and PlannedMeal.loggedMealId so double-clicks or
 *   network retries never create duplicate MealLog records.
 * - Recalculates nutrition server-side from authoritative Food rows.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const { id } = await context.params;
  const userId = authResult.session.userId;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const planned = await tx.plannedMeal.findUnique({
        where: { id },
        include: { mealPlan: true },
      });
      if (!planned) {
        return { kind: "not_found" as const };
      }
      assertRecordOwner(planned.mealPlan.userId, userId);

      // Durable idempotency guard: return existing MealLog if already logged
      if (planned.loggedMealId) {
        const existingLog = await tx.mealLog.findUnique({
          where: { id: planned.loggedMealId },
          include: { items: true },
        });
        return { kind: "already_logged" as const, mealLog: existingLog, planned };
      }

      const recipe = RECIPE_CATALOG.find((r) => r.id === planned.recipeId);
      if (!recipe) {
        return { kind: "recipe_missing" as const };
      }

      const scale = Number(planned.servings) / Math.max(1, recipe.baseServings);
      const foodIds = recipe.ingredients.map((i) => i.foodId);
      const dbFoods = await tx.food.findMany({ where: { id: { in: foodIds } } });
      const foodMap = new Map(dbFoods.map((f) => [f.id, f]));

      const itemsToCreate = [];
      for (const ing of recipe.ingredients) {
        const food = foodMap.get(ing.foodId);
        if (!food) continue;
        const grams = ing.quantityGrams * scale;
        const calc = calculateNutritionForGrams(
          {
            caloriesPer100g: Number(food.caloriesPer100g),
            proteinPer100g: Number(food.proteinPer100g),
            carbsPer100g: Number(food.carbsPer100g),
            fatPer100g: Number(food.fatPer100g),
            fiberPer100g: food.fiberPer100g ? Number(food.fiberPer100g) : undefined,
            sugarPer100g: food.sugarPer100g ? Number(food.sugarPer100g) : undefined,
          },
          grams
        );

        itemsToCreate.push({
          foodId: food.id,
          foodNameSnapshot: food.name,
          quantity: grams,
          quantityUnit: ing.unit,
          quantityInGrams: calc.quantityInGrams,
          servingLabel: `${Math.round(grams)} ${ing.unit}`,
          calories: calc.calories,
          protein: calc.protein,
          carbohydrates: calc.carbohydrates,
          fat: calc.fat,
          fiber: calc.fiber,
          sugar: calc.sugar,
          isCustomFoodSnapshot: false,
          isVerifiedSnapshot: food.isVerified,
        });
      }

      const createdLog = await tx.mealLog.create({
        data: {
          userId,
          externalKey: `planned:${planned.id}`,
          mealType: planned.mealType,
          localDateKey: planned.dateKey,
          notes: `Logged from Meal Planner (${recipe.name})`,
          items: { create: itemsToCreate },
        },
        include: { items: true },
      });

      const updatedPlanned = await tx.plannedMeal.update({
        where: { id: planned.id },
        data: { loggedMealId: createdLog.id, isPrepared: true },
      });

      return { kind: "created" as const, mealLog: createdLog, planned: updatedPlanned };
    });

    if (result.kind === "not_found") {
      return NextResponse.json({ error: "Planned meal not found." }, { status: 404 });
    }
    if (result.kind === "recipe_missing") {
      return NextResponse.json({ error: "Recipe definition not found." }, { status: 400 });
    }

    return NextResponse.json(
      {
        alreadyLogged: result.kind === "already_logged",
        mealLog: result.mealLog,
        plannedMeal: result.planned,
      },
      { status: result.kind === "already_logged" ? 200 : 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to log planned meal." }, { status: 500 });
  }
}
