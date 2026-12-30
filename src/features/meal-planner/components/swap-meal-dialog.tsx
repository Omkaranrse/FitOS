"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { findSwapAlternatives } from "../services/meal-plan-generator";
import type {
  PlannedMealRecord,
  RecipeDefinition,
  ResolvedRecipeNutrition,
} from "../types/meal-planner-types";
import type { UserHealthProfile } from "../../profile/types";
import { roundForDisplay } from "../../nutrition/services/nutrition-calculator";

export function SwapMealDialog({
  meal,
  profile,
  onSwap,
}: {
  meal: PlannedMealRecord;
  profile: UserHealthProfile | null;
  onSwap: (recipe: RecipeDefinition, nutrition: ResolvedRecipeNutrition) => void;
}) {
  const [open, setOpen] = useState(false);

  const alternatives = useMemo(
    () => findSwapAlternatives(meal, profile),
    [meal, profile]
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <ArrowLeftRight className="h-3.5 w-3.5" />
          Swap
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Swap {meal.title}</DialogTitle>
          <DialogDescription>
            Compatible alternatives filtered by your dietary preferences and allergies.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {alternatives.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#000000] bg-[#FFFFFF] py-8 text-center text-xs text-[#000000]">
              No additional compatible recipes found in this category.
            </p>
          ) : (
            alternatives.map(({ recipe, nutrition }) => (
              <div
                key={recipe.id}
                className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#000000]">{recipe.name}</p>
                    <p className="mt-0.5 text-xs text-[#000000]">
                      {recipe.cuisine} · {recipe.prepMinutes + recipe.cookMinutes} min · est. ₹
                      {nutrition.estimatedCostInr}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      onSwap(recipe, nutrition);
                      setOpen(false);
                    }}
                  >
                    Select
                  </Button>
                </div>

                {/* Comparison table */}
                <div className="mt-3 grid grid-cols-4 gap-2 rounded-xl bg-[#FFFFFF] p-2.5 text-[11px] tabular-nums">
                  {[
                    ["Cal", meal.nutrition.calories, nutrition.calories, ""],
                    ["Pro", meal.nutrition.protein, nutrition.protein, "g"],
                    ["Carb", meal.nutrition.carbohydrates, nutrition.carbohydrates, "g"],
                    ["Fat", meal.nutrition.fat, nutrition.fat, "g"],
                  ].map(([label, cur, alt, unit]) => {
                    const diff = Number(alt) - Number(cur);
                    return (
                      <div key={String(label)}>
                        <span className="text-[#000000]">{label}</span>
                        <p className="font-semibold text-[#000000]">
                          {roundForDisplay(Number(alt), label === "Cal" ? 0 : 1)}
                          {unit}
                        </p>
                        <Badge
                          variant={Math.abs(diff) < 5 ? "muted" : diff > 0 ? "default" : "sand"}
                          className="mt-0.5 py-0 px-1.5 text-[9.5px]"
                        >
                          {diff > 0 ? "+" : ""}
                          {roundForDisplay(diff, label === "Cal" ? 0 : 1)}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
