import { NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/prisma/client";
import { STATIC_FOOD_CATALOG } from "@/features/nutrition/data/food-catalog";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  if (!isDatabaseConfigured()) {
    const food = STATIC_FOOD_CATALOG.find((f) => f.id === id);
    if (!food) {
      return NextResponse.json({ error: "Food not found." }, { status: 404 });
    }
    return NextResponse.json({ source: "static_catalog", food });
  }

  try {
    const food = await prisma.food.findUnique({
      where: { id },
      include: { servings: true },
    });
    if (!food) {
      return NextResponse.json({ error: "Food not found." }, { status: 404 });
    }
    return NextResponse.json({ source: "postgresql", food });
  } catch {
    return NextResponse.json({ error: "Failed to load food record." }, { status: 500 });
  }
}
