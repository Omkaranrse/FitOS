"use client";

import React from "react";
import { Clock, Utensils } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RECIPE_CATALOG } from "../data/recipe-catalog";
import type { PlannedMealRecord } from "../types/meal-planner-types";
import { roundForDisplay } from "../../nutrition/services/nutrition-calculator";

export function RecipeDetailDialog({ meal }: { meal: PlannedMealRecord }) {
  const recipe = RECIPE_CATALOG.find((r) => r.id === meal.recipeId);
  if (!recipe) return null;

  const scale = meal.servings / Math.max(1, recipe.baseServings);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Utensils className="h-3.5 w-3.5" />
          Recipe
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle>{recipe.name}</DialogTitle>
          <DialogDescription>
            {recipe.description} · Indicative nutrition calculated from catalog records
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2 text-xs">
          <Badge variant="default" className="capitalize">
            {recipe.cuisine}
          </Badge>
          <Badge variant="outline" className="tabular-nums">
            <Clock className="h-3 w-3" />
            Prep {recipe.prepMinutes}m · Cook {recipe.cookMinutes}m
          </Badge>
          <Badge variant="sand" className="tabular-nums">
            {meal.servings} serving{meal.servings === 1 ? "" : "s"}
          </Badge>
        </div>

        <div className="grid grid-cols-4 gap-2 rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3 text-center text-xs tabular-nums">
          <div>
            <p className="text-[10px] text-[#000000]">Calories</p>
            <p className="font-semibold text-[#000000]">{roundForDisplay(meal.nutrition.calories, 0)}</p>
          </div>
          <div>
            <p className="text-[10px] text-[#000000]">Protein</p>
            <p className="font-semibold text-[#000000]">{roundForDisplay(meal.nutrition.protein, 1)}g</p>
          </div>
          <div>
            <p className="text-[10px] text-[#000000]">Carbs</p>
            <p className="font-semibold text-[#000000]">{roundForDisplay(meal.nutrition.carbohydrates, 1)}g</p>
          </div>
          <div>
            <p className="text-[10px] text-[#000000]">Fat</p>
            <p className="font-semibold text-[#000000]">{roundForDisplay(meal.nutrition.fat, 1)}g</p>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#000000]">Ingredients (scaled)</p>
          <ul className="mt-2 space-y-1.5 text-xs text-[#000000]">
            {recipe.ingredients.map((ing) => (
              <li key={`${ing.foodId}-${ing.label}`} className="flex justify-between gap-2">
                <span>{ing.label}</span>
                <span className="font-medium text-[#000000] tabular-nums">
                  {Math.round(ing.quantityGrams * scale)} {ing.unit}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#000000]">Preparation Steps</p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[#000000]">
            {recipe.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>
      </DialogContent>
    </Dialog>
  );
}
