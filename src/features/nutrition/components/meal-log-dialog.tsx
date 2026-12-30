"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Heart,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWellness } from "@/features/wellness/wellness-provider";
import { FOOD_CATEGORIES, MEAL_TYPE_META } from "../data/food-categories";
import {
  calculateNutritionForGrams,
  roundForDisplay,
} from "../services/nutrition-calculator";
import {
  evaluateFoodConflicts,
  searchFoods,
  type FoodSearchOptions,
} from "../services/food-search-service";
import type {
  FoodCategoryId,
  FoodRecord,
  MealType,
  ServingOption,
} from "../types/nutrition-types";
import { ServingSelector } from "./serving-selector";
import { CustomFoodDialog } from "./custom-food-dialog";
import { cn } from "@/lib/utils";

interface MealLogDialogProps {
  trigger?: React.ReactNode;
  defaultMealType?: MealType;
  targetDateKey?: string;
}

interface DraftItem {
  food: FoodRecord;
  servingOption: ServingOption;
  quantity: number;
  notes: string;
}

export function MealLogDialog({
  trigger,
  defaultMealType = "lunch",
  targetDateKey,
}: MealLogDialogProps) {
  const {
    allFoods,
    userProfile,
    foodPrefs,
    recentLoggedFoodIds,
    todayDateKey,
    logFoodEntry,
    recordRecentSearch,
    toggleFavoriteFoodById,
  } = useWellness();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FoodCategoryId | "all">("all");
  const [dietFilter, setDietFilter] =
    useState<FoodSearchOptions["dietaryFilter"]>("all");
  const [mealType, setMealType] = useState<MealType>(defaultMealType);
  const [selectedFood, setSelectedFood] = useState<FoodRecord | null>(null);
  const [selectedServing, setSelectedServing] = useState<ServingOption | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [notes, setNotes] = useState("");
  const [basket, setBasket] = useState<DraftItem[]>([]);

  const effectiveDateKey = targetDateKey ?? todayDateKey;

  const results = useMemo(
    () =>
      searchFoods(allFoods, {
        query,
        category,
        dietaryFilter: dietFilter,
        profile: userProfile,
        favoriteFoodIds: foodPrefs.favoriteFoodIds,
        recentFoodIds: recentLoggedFoodIds,
      }).slice(0, 40),
    [
      allFoods,
      query,
      category,
      dietFilter,
      userProfile,
      foodPrefs.favoriteFoodIds,
      recentLoggedFoodIds,
    ]
  );

  const selectedConflicts = useMemo(
    () => (selectedFood ? evaluateFoodConflicts(selectedFood, userProfile).conflicts : []),
    [selectedFood, userProfile]
  );

  const liveCalc = useMemo(() => {
    if (!selectedFood || !selectedServing || quantity <= 0) return null;
    return calculateNutritionForGrams(selectedFood, quantity * selectedServing.gramsEquivalent);
  }, [selectedFood, selectedServing, quantity]);

  const handleSelectFood = (food: FoodRecord) => {
    if (query.trim().length >= 2) {
      recordRecentSearch(query);
    }
    setSelectedFood(food);
    setSelectedServing(food.servingOptions[0]);
    setQuantity(1);
    setNotes("");
  };

  const handleConfirmSingle = () => {
    if (!selectedFood || !selectedServing || quantity <= 0) return;
    logFoodEntry({
      food: selectedFood,
      mealType,
      servingOption: selectedServing,
      quantity,
      dateKey: effectiveDateKey,
      notes,
    });
    setSelectedFood(null);
    setSelectedServing(null);
    setQuantity(1);
    setNotes("");
    if (basket.length === 0) {
      setOpen(false);
    }
  };

  const handleAddToBasket = () => {
    if (!selectedFood || !selectedServing || quantity <= 0) return;
    setBasket((prev) => [
      ...prev,
      { food: selectedFood, servingOption: selectedServing, quantity, notes },
    ]);
    setSelectedFood(null);
    setSelectedServing(null);
    setQuantity(1);
    setNotes("");
  };

  const handleSaveBasket = () => {
    for (const item of basket) {
      logFoodEntry({
        food: item.food,
        mealType,
        servingOption: item.servingOption,
        quantity: item.quantity,
        dateKey: effectiveDateKey,
        notes: item.notes,
      });
    }
    setBasket([]);
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setSelectedFood(null);
          setSelectedServing(null);
        }
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm">
            <Plus className="h-3.5 w-3.5" />
            Add Food
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-h-[92vh] overflow-hidden p-0 sm:max-w-[680px] flex flex-col">
        <div className="border-b border-[#000000]/[0.07] px-6 pt-5 pb-4">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <DialogTitle>
                {selectedFood ? selectedFood.name : "Search & log food"}
              </DialogTitle>
              {!selectedFood && (
                <CustomFoodDialog
                  onSaved={(saved) => handleSelectFood(saved)}
                  trigger={
                    <Button variant="outline" size="sm" type="button">
                      <Plus className="h-3.5 w-3.5" />
                      Custom food
                    </Button>
                  }
                />
              )}
            </div>
            <DialogDescription>
              {selectedFood
                ? `${selectedFood.source} · ${selectedFood.prepState.replace("_", " ")} basis`
                : `Browse ${allFoods.length} Indian & international foods with transparent serving conversions.`}
            </DialogDescription>
          </DialogHeader>

          {/* Meal type selector */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(Object.keys(MEAL_TYPE_META) as MealType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setMealType(type)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  mealType === type
                    ? "border-[#000000] bg-[#000000] text-[#FFFFFF]"
                    : "border-[#000000] bg-[#FFFFFF] text-[#000000] hover:bg-[#FFFFFF]"
                )}
              >
                {MEAL_TYPE_META[type].label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {!selectedFood ? (
            <div className="space-y-3.5">
              {/* Search input */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#000000]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search paneer, roti, dal, soya, banana, oats..."
                  className="h-10.5 w-full rounded-2xl border border-[#000000] bg-[#FFFFFF] pl-10 pr-9 text-sm text-[#000000] placeholder:text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#000000]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#000000] hover:bg-[#000000]/[0.06]"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Recent searches */}
              {!query && foodPrefs.recentSearches.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#000000]">
                    <Clock className="h-3 w-3" />
                    Recent:
                  </span>
                  {foodPrefs.recentSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="rounded-full bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] text-[#000000] border border-[#000000] hover:bg-[#FFFFFF] cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              )}

              {/* Dietary quick filters */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  ["all", "All"],
                  ["vegetarian", "Vegetarian"],
                  ["vegan", "Vegan"],
                  ["high_protein", "High Protein"],
                  ["gluten_free", "Gluten-Free"],
                  ["non_vegetarian", "Non-Veg"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      setDietFilter(id as FoodSearchOptions["dietaryFilter"])
                    }
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                      dietFilter === id
                        ? "bg-[#FFFFFF] text-[#000000]"
                        : "bg-[#FFFFFF] text-[#000000] hover:bg-[#FFFFFF]"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Category chips */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setCategory("all")}
                  className={cn(
                    "shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer",
                    category === "all"
                      ? "border-[#000000] bg-[#000000] text-[#FFFFFF]"
                      : "border-[#000000] bg-[#FFFFFF] text-[#000000]"
                  )}
                >
                  All categories
                </button>
                {FOOD_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={cn(
                      "shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer",
                      category === cat.id
                        ? "border-[#000000] bg-[#000000] text-[#FFFFFF]"
                        : "border-[#000000] bg-[#FFFFFF] text-[#000000]"
                    )}
                  >
                    {cat.shortLabel}
                  </button>
                ))}
              </div>

              {/* Search results */}
              <div className="space-y-2 pt-1">
                {results.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#000000] bg-[#FFFFFF] py-10 text-center">
                    <p className="text-sm font-medium text-[#000000]">
                      No matching foods found
                    </p>
                    <p className="mt-1 text-xs text-[#000000]">
                      Try another search term or create a custom food entry.
                    </p>
                  </div>
                ) : (
                  results.map(({ food, conflicts, isFavorite, isRecent }) => (
                    <div
                      key={food.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3 transition-all hover:bg-[#FFFFFF]"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectFood(food)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[13px] font-semibold text-[#000000]">
                            {food.name}
                          </span>
                          {food.isCustom && (
                            <Badge variant="sand" className="py-0 text-[9.5px]">
                              Custom
                            </Badge>
                          )}
                          {isRecent && (
                            <Badge variant="muted" className="py-0 text-[9.5px]">
                              Recent
                            </Badge>
                          )}
                          {conflicts.length > 0 && (
                            <Badge
                              variant="sand"
                              className="py-0 text-[9.5px] text-[#000000]"
                            >
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {conflicts.length === 1
                                ? conflicts[0].kind
                                : `${conflicts.length} alerts`}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#000000] tabular-nums">
                          <strong className="text-[#000000]">
                            {roundForDisplay(food.caloriesPer100g, 0)} kcal
                          </strong>{" "}
                          / 100{food.servingUnit === "ml" ? "ml" : "g"} · P{" "}
                          {roundForDisplay(food.proteinPer100g, 1)}g · C{" "}
                          {roundForDisplay(food.carbsPer100g, 1)}g · F{" "}
                          {roundForDisplay(food.fatPer100g, 1)}g
                        </p>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleFavoriteFoodById(food.id)}
                          className="rounded-full p-1.5 text-[#000000] hover:bg-[#FFFFFF] cursor-pointer"
                          aria-label={isFavorite ? "Remove favorite" : "Favorite food"}
                        >
                          <Heart
                            className={cn(
                              "h-4 w-4",
                              isFavorite && "fill-[#000000] text-[#000000]"
                            )}
                          />
                        </button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => handleSelectFood(food)}
                        >
                          Select
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            /* Selected food detail & serving calculation */
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedFood(null);
                  setSelectedServing(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#000000] hover:text-[#000000] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to search
              </button>

              <p className="text-xs leading-relaxed text-[#000000]">
                {selectedFood.description}
              </p>

              {/* Non-blocking preference / allergen alerts */}
              {selectedConflicts.length > 0 && (
                <div className="space-y-1 rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] p-3 text-xs text-[#000000]">
                  {selectedConflicts.map((c, idx) => (
                    <div key={`${c.kind}-${idx}`} className="flex items-center gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{c.message} You can still log this food if intended.</span>
                    </div>
                  ))}
                </div>
              )}

              {selectedServing && (
                <ServingSelector
                  food={selectedFood}
                  selectedOption={selectedServing}
                  quantity={quantity}
                  onSelectOption={setSelectedServing}
                  onQuantityChange={setQuantity}
                />
              )}

              {/* Live calculation card */}
              {liveCalc && (
                <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] via-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#000000]">
                      <Sparkles className="h-3 w-3" />
                      Live Nutrition
                    </span>
                    <span className="text-[11px] text-[#000000]">
                      {selectedFood.isCustom ? "User-provided" : "Reference estimate"}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                    {[
                      ["Calories", `${roundForDisplay(liveCalc.calories, 0)}`, "kcal"],
                      ["Protein", `${roundForDisplay(liveCalc.protein, 1)}`, "g"],
                      ["Carbs", `${roundForDisplay(liveCalc.carbohydrates, 1)}`, "g"],
                      ["Fat", `${roundForDisplay(liveCalc.fat, 1)}`, "g"],
                      ["Fiber", `${roundForDisplay(liveCalc.fiber, 1)}`, "g"],
                      ["Sugar", `${roundForDisplay(liveCalc.sugar, 1)}`, "g"],
                    ].map(([label, val, unit]) => (
                      <div
                        key={label}
                        className="rounded-xl bg-[#FFFFFF] px-2.5 py-2 text-center border border-[#000000]"
                      >
                        <p className="text-[10px] text-[#000000]">{label}</p>
                        <p className="mt-0.5 text-sm font-semibold text-[#000000] tabular-nums">
                          {val}
                          <span className="ml-0.5 text-[10px] font-normal text-[#000000]">
                            {unit}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="log-notes">Notes (optional)</Label>
                <Input
                  id="log-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Homemade with minimal oil"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleAddToBasket}
                  disabled={!liveCalc}
                >
                  Add & Keep Searching
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmSingle}
                  disabled={!liveCalc}
                  className="flex-1"
                >
                  Add to {MEAL_TYPE_META[mealType].label}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Queued multi-food basket bar */}
        {basket.length > 0 && (
          <div className="border-t border-[#000000]/[0.08] bg-[#FFFFFF] px-6 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-[#000000]">
                  {basket.length} queued:
                </span>
                {basket.map((item, idx) => (
                  <span
                    key={`${item.food.id}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-full bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] text-[#000000]"
                  >
                    {item.food.name.split(" ")[0]}
                    <button
                      type="button"
                      onClick={() => setBasket((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove queued item"
                    >
                      <Trash2 className="h-3 w-3 text-[#000000]" />
                    </button>
                  </span>
                ))}
              </div>
              <Button size="sm" onClick={handleSaveBasket}>
                Log All ({basket.length}) to {MEAL_TYPE_META[mealType].label}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
