import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";
import { generateGroceryList } from "@/features/meal-planner/services/grocery-service";
import { resolveRecipeNutrition } from "@/features/meal-planner/services/recipe-calculator";
import { RECIPE_CATALOG } from "@/features/meal-planner/data/recipe-catalog";

const createGrocerySchema = z.object({
  mealPlanId: z.string().uuid(),
});

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const { searchParams } = new URL(request.url);
  const mealPlanId = searchParams.get("mealPlanId");

  try {
    const lists = await prisma.groceryList.findMany({
      where: {
        userId: authResult.session.userId,
        ...(mealPlanId ? { mealPlanId } : {}),
      },
      include: { items: { orderBy: [{ category: "asc" }, { name: "asc" }] } },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json({ lists });
  } catch {
    return NextResponse.json({ error: "Failed to load grocery lists." }, { status: 500 });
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

  const parsed = createGrocerySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid mealPlanId." }, { status: 400 });
  }

  try {
    const plan = await prisma.mealPlan.findUnique({
      where: { id: parsed.data.mealPlanId },
      include: { plannedMeals: true, groceryList: { include: { items: true } } },
    });
    if (!plan) {
      return NextResponse.json({ error: "Meal plan not found." }, { status: 404 });
    }
    assertRecordOwner(plan.userId, authResult.session.userId);

    // Build plan DTO for deterministic grocery aggregator
    const recipeMap = new Map(RECIPE_CATALOG.map((r) => [r.id, r]));
    const aggregated = generateGroceryList({
      id: plan.id,
      name: plan.name,
      startDateKey: plan.startDateKey,
      durationDays: (plan.durationDays as 1 | 3 | 7) || 7,
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString(),
      meals: plan.plannedMeals
        .filter((pm) => recipeMap.has(pm.recipeId))
        .map((pm) => {
          const r = recipeMap.get(pm.recipeId)!;
          return {
            id: pm.id,
            dateKey: pm.dateKey,
            mealType: pm.mealType as "breakfast" | "lunch" | "dinner" | "snack",
            recipeId: pm.recipeId,
            title: pm.title,
            servings: Number(pm.servings),
            isPrepared: pm.isPrepared,
            loggedMealId: pm.loggedMealId,
            nutrition: resolveRecipeNutrition(r, Number(pm.servings)),
            thumbnail: r.thumbnail,
          };
        }),
    });

    const saved = await prisma.$transaction(async (tx) => {
      const list =
        plan.groceryList ??
        (await tx.groceryList.create({
          data: {
            userId: authResult.session.userId,
            mealPlanId: plan.id,
          },
          include: { items: true },
        }));

      const purchasedSet = new Set(
        (list.items ?? [])
          .filter((i) => i.isPurchased)
          .map((i) => `${i.name.toLowerCase()}::${i.unit}`)
      );

      // Preserve custom items (unit === "unit") while replacing aggregated recipe rows
      await tx.groceryItem.deleteMany({
        where: { groceryListId: list.id, unit: { in: ["g", "ml"] } },
      });

      if (aggregated.length > 0) {
        await tx.groceryItem.createMany({
          data: aggregated.map((item) => ({
            groceryListId: list.id,
            name: item.name,
            quantity: item.quantity,
            unit: item.unit,
            category: item.category,
            isPurchased: purchasedSet.has(`${item.name.toLowerCase()}::${item.unit}`),
            estimatedCostInr: item.estimatedCostInr,
          })),
        });
      }

      return tx.groceryList.findUnique({
        where: { id: list.id },
        include: { items: { orderBy: [{ category: "asc" }, { name: "asc" }] } },
      });
    });

    return NextResponse.json({ groceryList: saved }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to generate grocery list." }, { status: 500 });
  }
}
