import type { FoodCategoryMeta, MealType } from "../types/nutrition-types";

export const FOOD_CATEGORIES: FoodCategoryMeta[] = [
  { id: "indian_breakfast", label: "Indian Breakfast", shortLabel: "Breakfast" },
  { id: "indian_breads", label: "Indian Breads", shortLabel: "Breads" },
  { id: "rice_and_grains", label: "Rice & Grains", shortLabel: "Grains" },
  { id: "dal_and_legumes", label: "Dal & Legumes", shortLabel: "Dal & Legumes" },
  { id: "vegetables", label: "Vegetables", shortLabel: "Vegetables" },
  { id: "fruits", label: "Fruits", shortLabel: "Fruits" },
  { id: "dairy", label: "Dairy", shortLabel: "Dairy" },
  { id: "paneer_and_cheese", label: "Paneer & Cheese", shortLabel: "Paneer & Cheese" },
  { id: "soya_and_plant_protein", label: "Soya & Plant Protein", shortLabel: "Plant Protein" },
  { id: "nuts_and_seeds", label: "Nuts & Seeds", shortLabel: "Nuts & Seeds" },
  { id: "beverages", label: "Beverages", shortLabel: "Beverages" },
  { id: "snacks", label: "Snacks", shortLabel: "Snacks" },
  { id: "international_foods", label: "International Foods", shortLabel: "International" },
  { id: "protein_supplements", label: "Protein Supplements", shortLabel: "Protein" },
];

export const MEAL_TYPE_META: Record<MealType, { label: string; defaultTime: string; thumbnail: string }> = {
  breakfast: { label: "Breakfast", defaultTime: "08:30", thumbnail: "/images/meals/breakfast.png" },
  lunch: { label: "Lunch", defaultTime: "13:00", thumbnail: "/images/meals/lunch.jpg" },
  dinner: { label: "Dinner", defaultTime: "19:30", thumbnail: "/images/meals/dinner.jpg" },
  snack: { label: "Snacks", defaultTime: "16:30", thumbnail: "/images/meals/snack.jpg" },
};
