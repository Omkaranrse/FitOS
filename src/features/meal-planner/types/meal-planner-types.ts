import type { DietaryTag, MealType } from "../../nutrition/types/nutrition-types";
import type { FoodBudget, FoodPreference } from "../../profile/types";

export type GroceryCategory =
  | "Dairy"
  | "Grains"
  | "Pulses"
  | "Vegetables"
  | "Fruits"
  | "Protein"
  | "Nuts & Seeds"
  | "Pantry";

export interface RecipeIngredientRef {
  foodId: string;
  label: string;
  quantityGrams: number;
  unit: "g" | "ml";
  groceryCategory: GroceryCategory;
  estimatedCostInr: number;
}

export interface RecipeDefinition {
  id: string;
  name: string;
  description: string;
  mealType: MealType;
  cuisine: string;
  prepMinutes: number;
  cookMinutes: number;
  baseServings: number;
  budgetTier: FoodBudget;
  thumbnail: string;
  ingredients: RecipeIngredientRef[];
  steps: string[];
  isEstimate: true;
}

export interface ResolvedRecipeNutrition {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
  sugar: number;
  estimatedCostInr: number;
  dietaryTags: DietaryTag[];
  allergens: string[];
  missingFoodIds: string[];
}

export interface PlannedMealRecord {
  id: string;
  dateKey: string; // Local YYYY-MM-DD
  mealType: MealType;
  recipeId: string;
  title: string;
  servings: number;
  isPrepared: boolean;
  loggedMealId: string | null; // Idempotency guard for one-click logging
  nutrition: ResolvedRecipeNutrition;
  thumbnail: string;
}

export interface MealPlanRecord {
  id: string;
  name: string;
  startDateKey: string;
  durationDays: 1 | 3 | 7;
  meals: PlannedMealRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface GroceryItemRecord {
  id: string;
  name: string;
  quantity: number;
  unit: "g" | "ml" | "unit";
  category: GroceryCategory;
  estimatedCostInr: number;
  isPurchased: boolean;
  isCustom: boolean;
}

export interface MealPlanGeneratorSettings {
  durationDays: 1 | 3 | 7;
  mealsPerDay: 3 | 4;
  foodPreference: FoodPreference;
  excludeEggs: boolean;
  preferredCuisines: string[];
  maxCookMinutes: number;
  budget: FoodBudget;
  allowRepetition: boolean;
}

export const MEAL_CALORIE_SHARE: Record<MealType, number> = {
  breakfast: 0.25,
  lunch: 0.35,
  snack: 0.1,
  dinner: 0.3,
};
