import { PrismaClient } from "@prisma/client";
import { STATIC_FOOD_CATALOG } from "../src/features/nutrition/data/food-catalog";

const prisma = new PrismaClient();

/**
 * Idempotent seed for the public FitOS food catalog (114 reference estimate items).
 * - Never overwrites user-created CustomFood records.
 * - Preserves `isVerified: false` on reference estimate records.
 * - Safe to run repeatedly without duplicating rows.
 */
async function main() {
  console.log(`Seeding ${STATIC_FOOD_CATALOG.length} public food catalog records...`);

  for (const food of STATIC_FOOD_CATALOG) {
    await prisma.food.upsert({
      where: { id: food.id },
      update: {
        name: food.name,
        normalizedName: food.normalizedName,
        aliases: food.aliases,
        category: food.category,
        cuisine: food.cuisine,
        description: food.description,
        prepState: food.prepState,
        servingSize: food.servingSize,
        servingUnit: food.servingUnit,
        caloriesPer100g: food.caloriesPer100g,
        proteinPer100g: food.proteinPer100g,
        carbsPer100g: food.carbsPer100g,
        fatPer100g: food.fatPer100g,
        fiberPer100g: food.fiberPer100g ?? null,
        sugarPer100g: food.sugarPer100g ?? null,
        source: food.source,
        sourceReference: food.sourceReference ?? null,
        isVerified: food.isVerified,
        dietaryTags: food.dietaryTags,
        allergens: food.allergens,
      },
      create: {
        id: food.id,
        name: food.name,
        normalizedName: food.normalizedName,
        aliases: food.aliases,
        category: food.category,
        cuisine: food.cuisine,
        description: food.description,
        prepState: food.prepState,
        servingSize: food.servingSize,
        servingUnit: food.servingUnit,
        caloriesPer100g: food.caloriesPer100g,
        proteinPer100g: food.proteinPer100g,
        carbsPer100g: food.carbsPer100g,
        fatPer100g: food.fatPer100g,
        fiberPer100g: food.fiberPer100g ?? null,
        sugarPer100g: food.sugarPer100g ?? null,
        source: food.source,
        sourceReference: food.sourceReference ?? null,
        isVerified: food.isVerified,
        dietaryTags: food.dietaryTags,
        allergens: food.allergens,
      },
    });

    for (const srv of food.servingOptions) {
      await prisma.foodServing.upsert({
        where: { id: srv.id },
        update: {
          label: srv.label,
          unit: srv.unit,
          equivalentGrams: srv.gramsEquivalent,
          isApproximate: srv.isApproximate,
        },
        create: {
          id: srv.id,
          foodId: food.id,
          label: srv.label,
          unit: srv.unit,
          equivalentGrams: srv.gramsEquivalent,
          isApproximate: srv.isApproximate,
        },
      });
    }
  }

  const count = await prisma.food.count();
  console.log(`Done. Public food catalog now has ${count} records.`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
