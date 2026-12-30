import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";

const patchMealSchema = z.object({
  itemId: z.string().uuid(),
  quantityInGrams: z.number().positive().max(5000),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const { id } = await context.params;

  try {
    const meal = await prisma.mealLog.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!meal) return NextResponse.json({ error: "Meal log not found." }, { status: 404 });
    assertRecordOwner(meal.userId, authResult.session.userId);
    return NextResponse.json({ meal });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load meal log." }, { status: 500 });
  }
}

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

  const parsed = patchMealSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  try {
    const meal = await prisma.mealLog.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!meal) return NextResponse.json({ error: "Meal log not found." }, { status: 404 });
    assertRecordOwner(meal.userId, authResult.session.userId);

    const targetItem = meal.items.find((i) => i.id === parsed.data.itemId);
    if (!targetItem) {
      return NextResponse.json({ error: "Meal item not found." }, { status: 404 });
    }

    const oldGrams = Number(targetItem.quantityInGrams);
    const ratio = parsed.data.quantityInGrams / Math.max(0.0001, oldGrams);

    const updatedItem = await prisma.mealLogItem.update({
      where: { id: targetItem.id },
      data: {
        quantity: Number(targetItem.quantity) * ratio,
        quantityInGrams: parsed.data.quantityInGrams,
        calories: Number(targetItem.calories) * ratio,
        protein: Number(targetItem.protein) * ratio,
        carbohydrates: Number(targetItem.carbohydrates) * ratio,
        fat: Number(targetItem.fat) * ratio,
        fiber: Number(targetItem.fiber) * ratio,
        sugar: Number(targetItem.sugar) * ratio,
      },
    });

    return NextResponse.json({ item: updatedItem });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update meal item." }, { status: 500 });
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
    const meal = await prisma.mealLog.findUnique({ where: { id } });
    if (!meal) return NextResponse.json({ error: "Meal log not found." }, { status: 404 });
    assertRecordOwner(meal.userId, authResult.session.userId);

    await prisma.mealLog.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete meal log." }, { status: 500 });
  }
}
