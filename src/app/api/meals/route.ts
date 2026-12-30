import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { mealTypeSchema, servingUnitSchema } from "@/features/nutrition/schemas/nutrition-schemas";
import { calculateNutritionForGrams } from "@/features/nutrition/services/nutrition-calculator";

const createMealSchema = z.object({
  mealType: mealTypeSchema,
  localDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(240).optional(),
  items: z
    .array(
      z.object({
        foodId: z.string().optional(),
        customFoodId: z.string().uuid().optional(),
        quantity: z.number().positive().max(2000),
        quantityUnit: servingUnitSchema,
        quantityInGrams: z.number().positive().max(5000),
        servingLabel: z.string().max(120).optional(),
      })
    )
    .min(1)
    .max(20),
});

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  const { searchParams } = new URL(request.url);
  const dateKey = searchParams.get("date");

  try {
    const meals = await prisma.mealLog.findMany({
      where: {
        userId: authResult.session.userId,
        ...(dateKey ? { localDateKey: dateKey } : {}),
      },
      include: { items: true },
      orderBy: { loggedAt: "asc" },
      take: 100,
    });
    return NextResponse.json({ meals });
  } catch {
    return NextResponse.json({ error: "Failed to load meal logs." }, { status: 500 });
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

  const parsed = createMealSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const computedItems = [];

    for (const item of parsed.data.items) {
      if (item.customFoodId) {
        const cf = await prisma.customFood.findUnique({ where: { id: item.customFoodId } });
        if (!cf || cf.userId !== authResult.session.userId) {
          return NextResponse.json({ error: "Custom food not found." }, { status: 404 });
        }
        const calc = calculateNutritionForGrams(
          {
            caloriesPer100g: Number(cf.caloriesPer100g),
            proteinPer100g: Number(cf.proteinPer100g),
            carbsPer100g: Number(cf.carbsPer100g),
            fatPer100g: Number(cf.fatPer100g),
            fiberPer100g: cf.fiberPer100g ? Number(cf.fiberPer100g) : undefined,
            sugarPer100g: cf.sugarPer100g ? Number(cf.sugarPer100g) : undefined,
          },
          item.quantityInGrams
        );
        computedItems.push({
          customFoodId: cf.id,
          foodNameSnapshot: cf.name,
          quantity: item.quantity,
          quantityUnit: item.quantityUnit,
          quantityInGrams: calc.quantityInGrams,
          servingLabel: item.servingLabel ?? null,
          calories: calc.calories,
          protein: calc.protein,
          carbohydrates: calc.carbohydrates,
          fat: calc.fat,
          fiber: calc.fiber,
          sugar: calc.sugar,
          isCustomFoodSnapshot: true,
          isVerifiedSnapshot: false,
        });
      } else if (item.foodId) {
        const food = await prisma.food.findUnique({ where: { id: item.foodId } });
        if (!food) {
          return NextResponse.json({ error: "Referenced food not found." }, { status: 404 });
        }
        // Recalculate deterministically on the server — never trust client macros
        const calc = calculateNutritionForGrams(
          {
            caloriesPer100g: Number(food.caloriesPer100g),
            proteinPer100g: Number(food.proteinPer100g),
            carbsPer100g: Number(food.carbsPer100g),
            fatPer100g: Number(food.fatPer100g),
            fiberPer100g: food.fiberPer100g ? Number(food.fiberPer100g) : undefined,
            sugarPer100g: food.sugarPer100g ? Number(food.sugarPer100g) : undefined,
          },
          item.quantityInGrams
        );
        computedItems.push({
          foodId: food.id,
          foodNameSnapshot: food.name,
          quantity: item.quantity,
          quantityUnit: item.quantityUnit,
          quantityInGrams: calc.quantityInGrams,
          servingLabel: item.servingLabel ?? null,
          calories: calc.calories,
          protein: calc.protein,
          carbohydrates: calc.carbohydrates,
          fat: calc.fat,
          fiber: calc.fiber,
          sugar: calc.sugar,
          isCustomFoodSnapshot: false,
          isVerifiedSnapshot: food.isVerified,
        });
      } else {
        return NextResponse.json(
          { error: "Each meal item must reference a foodId or customFoodId." },
          { status: 400 }
        );
      }
    }

    const created = await prisma.mealLog.create({
      data: {
        userId: authResult.session.userId,
        mealType: parsed.data.mealType,
        localDateKey: parsed.data.localDateKey,
        notes: parsed.data.notes ?? null,
        items: { create: computedItems },
      },
      include: { items: true },
    });

    return NextResponse.json({ meal: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to log meal." }, { status: 500 });
  }
}
