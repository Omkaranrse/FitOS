import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { customFoodFormSchema } from "@/features/nutrition/schemas/nutrition-schemas";
import { buildCustomFoodRecord } from "@/features/nutrition/services/meal-service";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const foods = await prisma.customFood.findMany({
      where: { userId: authResult.session.userId },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ foods });
  } catch {
    return NextResponse.json({ error: "Failed to load custom foods." }, { status: 500 });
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

  const parsed = customFoodFormSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const record = buildCustomFoodRecord(parsed.data);

  try {
    const created = await prisma.customFood.create({
      data: {
        userId: authResult.session.userId,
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
    return NextResponse.json({ food: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to save custom food." }, { status: 500 });
  }
}
