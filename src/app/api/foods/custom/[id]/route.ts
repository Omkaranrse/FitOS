import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";
import { customFoodFormSchema } from "@/features/nutrition/schemas/nutrition-schemas";
import { buildCustomFoodRecord } from "@/features/nutrition/services/meal-service";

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

  const parsed = customFoodFormSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.customFood.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Custom food not found." }, { status: 404 });
    }
    assertRecordOwner(existing.userId, authResult.session.userId);

    const record = buildCustomFoodRecord(parsed.data, id);
    const updated = await prisma.customFood.update({
      where: { id },
      data: {
        name: record.name,
        normalizedName: record.normalizedName,
        category: record.category,
        cuisine: record.cuisine,
        description: record.description,
        servingSize: record.servingSize,
        servingUnit: record.servingUnit,
        caloriesPer100g: record.caloriesPer100g,
        proteinPer100g: record.proteinPer100g,
        carbsPer100g: record.carbsPer100g,
        fatPer100g: record.fatPer100g,
        fiberPer100g: record.fiberPer100g ?? null,
        sugarPer100g: record.sugarPer100g ?? null,
        dietaryTags: record.dietaryTags,
        allergens: record.allergens,
        isVerified: false,
      },
    });
    return NextResponse.json({ food: updated });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update custom food." }, { status: 500 });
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
    const existing = await prisma.customFood.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Custom food not found." }, { status: 404 });
    }
    assertRecordOwner(existing.userId, authResult.session.userId);

    const refs = await prisma.mealLogItem.count({ where: { customFoodId: id } });
    if (refs > 0) {
      return NextResponse.json(
        { error: "Cannot delete a custom food referenced by historical meal logs." },
        { status: 409 }
      );
    }

    await prisma.customFood.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete custom food." }, { status: 500 });
  }
}
