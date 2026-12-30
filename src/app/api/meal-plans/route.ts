import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { RECIPE_CATALOG } from "@/features/meal-planner/data/recipe-catalog";
import { resolveRecipeNutrition } from "@/features/meal-planner/services/recipe-calculator";
import { mealTypeSchema } from "@/features/nutrition/schemas/nutrition-schemas";

const savePlanSchema = z.object({
  name: z.string().min(2).max(100),
  startDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  durationDays: z.union([z.literal(1), z.literal(3), z.literal(7)]),
  meals: z.array(
    z.object({
      dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      mealType: mealTypeSchema,
      recipeId: z.string().min(1),
      servings: z.number().min(0.25).max(6),
      isPrepared: z.boolean().optional(),
    })
  ),
});

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const plans = await prisma.mealPlan.findMany({
      where: { userId: authResult.session.userId },
      include: {
        plannedMeals: { orderBy: { dateKey: "asc" } },
        groceryList: { include: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    return NextResponse.json({ plans });
  } catch {
    return NextResponse.json({ error: "Failed to load meal plans." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = savePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  try {
    // Recalculate every planned meal's nutrition server-side from authoritative catalog records
    const recipeMap = new Map(RECIPE_CATALOG.map((r) => [r.id, r]));
    const mealsData = [];

    for (const m of parsed.data.meals) {
      const recipe = recipeMap.get(m.recipeId);
      if (!recipe) {
        return NextResponse.json({ error: `Unknown recipe: ${m.recipeId}` }, { status: 400 });
      }
      const nutrition = resolveRecipeNutrition(recipe, m.servings);
      mealsData.push({
        dateKey: m.dateKey,
        mealType: m.mealType,
        recipeId: recipe.id,
        title: recipe.name,
        servings: m.servings,
        isPrepared: m.isPrepared ?? false,
        calories: nutrition.calories,
        protein: nutrition.protein,
        carbs: nutrition.carbohydrates,
        fat: nutrition.fat,
      });
    }

    const created = await prisma.mealPlan.create({
      data: {
        userId: authResult.session.userId,
        name: parsed.data.name,
        startDateKey: parsed.data.startDateKey,
        durationDays: parsed.data.durationDays,
        plannedMeals: { create: mealsData },
      },
      include: { plannedMeals: true },
    });

    return NextResponse.json({ plan: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to save meal plan." }, { status: 500 });
  }
}
