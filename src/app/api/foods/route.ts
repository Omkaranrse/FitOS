import { NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/prisma/client";
import { STATIC_FOOD_CATALOG } from "@/features/nutrition/data/food-catalog";
import { searchFoods } from "@/features/nutrition/services/food-search-service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "all";
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 40));

  if (!isDatabaseConfigured()) {
    const results = searchFoods(STATIC_FOOD_CATALOG, {
      query,
      category: category as "all",
    }).slice(0, limit);
    return NextResponse.json({
      source: "static_catalog",
      foods: results.map((r) => r.food),
      total: results.length,
    });
  }

  try {
    const where: Record<string, unknown> = {};
    if (category && category !== "all") {
      where.category = category;
    }
    if (query.trim()) {
      where.OR = [
        { normalizedName: { contains: query.trim().toLowerCase() } },
        { aliases: { has: query.trim().toLowerCase() } },
      ];
    }

    const foods = await prisma.food.findMany({
      where,
      include: { servings: true },
      take: limit,
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ source: "postgresql", foods, total: foods.length });
  } catch {
    return NextResponse.json({ error: "Failed to query food catalog." }, { status: 500 });
  }
}
