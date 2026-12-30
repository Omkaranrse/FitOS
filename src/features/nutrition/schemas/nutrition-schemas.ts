import { z } from "zod";

export const servingUnitSchema = z.enum([
  "g",
  "ml",
  "piece",
  "bowl",
  "cup",
  "glass",
  "slice",
  "tbsp",
  "tsp",
  "scoop",
]);

export const foodCategorySchema = z.enum([
  "indian_breakfast",
  "indian_breads",
  "rice_and_grains",
  "dal_and_legumes",
  "vegetables",
  "fruits",
  "dairy",
  "paneer_and_cheese",
  "soya_and_plant_protein",
  "nuts_and_seeds",
  "beverages",
  "snacks",
  "international_foods",
  "protein_supplements",
]);

export const mealTypeSchema = z.enum(["breakfast", "lunch", "dinner", "snack"]);

export const customFoodFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter a food name (at least 2 characters).")
    .max(80, "Keep the name under 80 characters."),
  category: foodCategorySchema,
  cuisine: z.string().trim().min(2).max(40),
  servingSize: z.number({ message: "Enter serving size." }).positive("Must be greater than 0.").max(2000),
  servingUnit: z.enum(["g", "ml"]),
  calories: z.number({ message: "Enter calories." }).min(0, "Cannot be negative.").max(4000),
  protein: z.number({ message: "Enter protein." }).min(0, "Cannot be negative.").max(250),
  carbs: z.number({ message: "Enter carbs." }).min(0, "Cannot be negative.").max(400),
  fat: z.number({ message: "Enter fat." }).min(0, "Cannot be negative.").max(250),
  fiber: z.number().min(0).max(150).optional(),
  sugar: z.number().min(0).max(250).optional(),
  allergensText: z.string().max(160),
  dietaryType: z.enum(["vegetarian", "vegan", "eggetarian", "non_vegetarian"]),
  description: z.string().max(160).optional(),
});

export type CustomFoodFormValues = z.infer<typeof customFoodFormSchema>;

export const mealLogEntrySchema = z.object({
  id: z.string().min(1),
  foodId: z.string().nullable(),
  foodNameSnapshot: z.string().min(1),
  foodCategorySnapshot: foodCategorySchema.optional(),
  mealType: mealTypeSchema,
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantity: z.number().positive(),
  quantityUnit: servingUnitSchema,
  quantityInGrams: z.number().positive(),
  servingLabel: z.string().optional(),
  calories: z.number().min(0),
  protein: z.number().min(0),
  carbohydrates: z.number().min(0),
  fat: z.number().min(0),
  fiber: z.number().min(0),
  sugar: z.number().min(0),
  isCustomFoodSnapshot: z.boolean(),
  isVerifiedSnapshot: z.boolean(),
  loggedAt: z.string(),
  timeLabel: z.string(),
  notes: z.string().optional(),
});

export const foodRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  normalizedName: z.string().min(1),
  aliases: z.array(z.string()),
  category: foodCategorySchema,
  cuisine: z.string(),
  description: z.string(),
  prepState: z.enum(["raw", "cooked", "dry", "prepared", "ready_to_eat"]),
  servingSize: z.number().positive(),
  servingUnit: servingUnitSchema,
  servingOptions: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      unit: servingUnitSchema,
      gramsEquivalent: z.number().positive(),
      isApproximate: z.boolean(),
      notes: z.string().optional(),
    })
  ),
  caloriesPer100g: z.number().min(0),
  proteinPer100g: z.number().min(0),
  carbsPer100g: z.number().min(0),
  fatPer100g: z.number().min(0),
  fiberPer100g: z.number().min(0).optional(),
  sugarPer100g: z.number().min(0).optional(),
  source: z.enum([
    "IFCT Reference Estimate",
    "USDA Reference Estimate",
    "Typical Product Label Estimate",
    "User Provided",
  ]),
  sourceReference: z.string().optional(),
  isVerified: z.boolean(),
  isCustom: z.boolean(),
  dietaryTags: z.array(
    z.enum([
      "vegetarian",
      "vegan",
      "eggetarian",
      "non_vegetarian",
      "dairy",
      "gluten_free",
      "high_protein",
    ])
  ),
  allergens: z.array(z.string()),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});
