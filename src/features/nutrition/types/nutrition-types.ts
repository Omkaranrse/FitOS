export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export type FoodCategoryId =
  | "indian_breakfast"
  | "indian_breads"
  | "rice_and_grains"
  | "dal_and_legumes"
  | "vegetables"
  | "fruits"
  | "dairy"
  | "paneer_and_cheese"
  | "soya_and_plant_protein"
  | "nuts_and_seeds"
  | "beverages"
  | "snacks"
  | "international_foods"
  | "protein_supplements";

export type PrepState = "raw" | "cooked" | "dry" | "prepared" | "ready_to_eat";

export type DietaryTag =
  | "vegetarian"
  | "vegan"
  | "eggetarian"
  | "non_vegetarian"
  | "dairy"
  | "gluten_free"
  | "high_protein";

export type ServingUnit =
  | "g"
  | "ml"
  | "piece"
  | "bowl"
  | "cup"
  | "glass"
  | "slice"
  | "tbsp"
  | "tsp"
  | "scoop";

export interface ServingOption {
  id: string;
  label: string;
  unit: ServingUnit;
  gramsEquivalent: number;
  isApproximate: boolean;
  notes?: string;
}

export interface FoodRecord {
  id: string;
  name: string;
  normalizedName: string;
  aliases: string[];
  category: FoodCategoryId;
  cuisine: string;
  description: string;
  prepState: PrepState;
  servingSize: number;
  servingUnit: ServingUnit;
  servingOptions: ServingOption[];
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g?: number;
  sugarPer100g?: number;
  source: "IFCT Reference Estimate" | "USDA Reference Estimate" | "Typical Product Label Estimate" | "User Provided";
  sourceReference?: string;
  isVerified: boolean;
  isCustom: boolean;
  dietaryTags: DietaryTag[];
  allergens: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CalculatedNutrition {
  quantityInGrams: number;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
  sugar: number;
}

export interface MealLogEntry {
  id: string;
  foodId: string | null;
  foodNameSnapshot: string;
  foodCategorySnapshot?: FoodCategoryId;
  mealType: MealType;
  dateKey: string; // Local YYYY-MM-DD
  quantity: number;
  quantityUnit: ServingUnit;
  quantityInGrams: number;
  servingLabel?: string;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
  sugar: number;
  isCustomFoodSnapshot: boolean;
  isVerifiedSnapshot: boolean;
  loggedAt: string; // ISO timestamp
  timeLabel: string; // Local HH:mm
  notes?: string;
}

export interface DailyNutritionTotals {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
  sugar: number;
  entryCount: number;
}

export interface PreferenceConflict {
  kind: "preference" | "eggs" | "allergen" | "disliked" | "restriction";
  severity: "warning" | "caution";
  message: string;
}

export interface FoodSearchPreferences {
  recentSearches: string[];
  favoriteFoodIds: string[];
}

export interface FoodCategoryMeta {
  id: FoodCategoryId;
  label: string;
  shortLabel: string;
}
