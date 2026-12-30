import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";
import { RECIPE_CATALOG } from "@/features/meal-planner/data/recipe-catalog";
import { resolveRecipeNutrition } from "@/features/meal-planner/services/recipe-calculator";

const patchPlannedSchema = z.object({
  recipeId: z.string().min(1).optional(),
  servings: z.number().min(0.25).max(6).optional(),
  isPrepared: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = patchPlannedSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  try {
    const existing = await prisma.plannedMeal.findUnique({
      where: { id },
      include: { mealPlan: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Planned meal not found." }, { status: 404 });
    }
    assertRecordOwner(existing.mealPlan.userId, authResult.session.userId);

    const recipeId = parsed.data.recipeId ?? existing.recipeId;
    const servings = parsed.data.servings ?? Number(existing.servings);
    const recipe = RECIPE_CATALOG.find((r) => r.id === recipeId);
    if (!recipe) {
      return NextResponse.json({ error: "Recipe not found." }, { status: 404 });
    }
    const nutrition = resolveRecipeNutrition(recipe, servings);

    const updated = await prisma.plannedMeal.update({
      where: { id },
      data: {
        recipeId: recipe.id,
        title: recipe.name,
        servings,
        isPrepared: parsed.data.isPrepared ?? existing.isPrepared,
        calories: nutrition.calories,
        protein: nutrition.protein,
        carbs: nutrition.carbohydrates,
        fat: nutrition.fat,
      },
    });
    return NextResponse.json({ meal: updated });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update planned meal." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const { id } = await context.params;

  try {
    const existing = await prisma.plannedMeal.findUnique({
      where: { id },
      include: { mealPlan: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Planned meal not found." }, { status: 404 });
    }
    assertRecordOwner(existing.mealPlan.userId, authResult.session.userId);

    await prisma.plannedMeal.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete planned meal." }, { status: 500 });
  }
}
