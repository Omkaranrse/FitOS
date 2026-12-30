"use client";

import React, { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  customFoodFormSchema,
  type CustomFoodFormValues,
} from "../schemas/nutrition-schemas";
import { FOOD_CATEGORIES } from "../data/food-categories";
import type { FoodCategoryId, FoodRecord } from "../types/nutrition-types";
import { useWellness } from "@/features/wellness/wellness-provider";
import { roundForDisplay } from "../services/nutrition-calculator";

interface CustomFoodDialogProps {
  trigger?: React.ReactNode;
  editingFood?: FoodRecord;
  onSaved?: (food: FoodRecord) => void;
}

export function CustomFoodDialog({
  trigger,
  editingFood,
  onSaved,
}: CustomFoodDialogProps) {
  const [open, setOpen] = useState(false);
  const { saveCustomFood } = useWellness();

  const defaultScale = editingFood ? editingFood.servingSize / 100 : 1;

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<CustomFoodFormValues>({
    resolver: zodResolver(customFoodFormSchema),
    defaultValues: editingFood
      ? {
          name: editingFood.name,
          category: editingFood.category,
          cuisine: editingFood.cuisine,
          servingSize: editingFood.servingSize,
          servingUnit: editingFood.servingUnit === "ml" ? "ml" : "g",
          calories: roundForDisplay(editingFood.caloriesPer100g * defaultScale, 0),
          protein: roundForDisplay(editingFood.proteinPer100g * defaultScale, 1),
          carbs: roundForDisplay(editingFood.carbsPer100g * defaultScale, 1),
          fat: roundForDisplay(editingFood.fatPer100g * defaultScale, 1),
          fiber:
            editingFood.fiberPer100g !== undefined
              ? roundForDisplay(editingFood.fiberPer100g * defaultScale, 1)
              : undefined,
          sugar:
            editingFood.sugarPer100g !== undefined
              ? roundForDisplay(editingFood.sugarPer100g * defaultScale, 1)
              : undefined,
          allergensText: editingFood.allergens.join(", "),
          dietaryType: editingFood.dietaryTags.includes("vegan")
            ? "vegan"
            : editingFood.dietaryTags.includes("non_vegetarian")
              ? "non_vegetarian"
              : editingFood.dietaryTags.includes("eggetarian")
                ? "eggetarian"
                : "vegetarian",
          description: editingFood.description,
        }
      : {
          name: "",
          category: "snacks",
          cuisine: "Indian",
          servingSize: 100,
          servingUnit: "g",
          calories: 0,
          protein: 0,
          carbs: 0,
          fat: 0,
          fiber: undefined,
          sugar: undefined,
          allergensText: "",
          dietaryType: "vegetarian",
          description: "",
        },
  });

  const category = useWatch({ control, name: "category" });
  const servingUnit = useWatch({ control, name: "servingUnit" });
  const dietaryType = useWatch({ control, name: "dietaryType" });

  const onSubmit = (values: CustomFoodFormValues) => {
    const saved = saveCustomFood(values, editingFood?.id);
    onSaved?.(saved);
    if (!editingFood) {
      reset();
    }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" size="sm">
            <Plus className="h-3.5 w-3.5" />
            Custom Food
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{editingFood ? "Edit custom food" : "Create custom food"}</DialogTitle>
          <DialogDescription>
            User-provided entries are stored locally and clearly labeled as unverified.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cf-name">Food name</Label>
            <Input id="cf-name" placeholder="e.g. Homemade Protein Ladoo" {...register("name")} />
            {errors.name && <p className="text-[11px] text-[#000000]">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={category}
                onValueChange={(v) => setValue("category", v as FoodCategoryId)}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FOOD_CATEGORIES.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cf-cuisine">Cuisine</Label>
              <Input id="cf-cuisine" {...register("cuisine")} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cf-size">Serving basis</Label>
              <Input
                id="cf-size"
                type="number"
                step="1"
                {...register("servingSize", { valueAsNumber: true })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Unit</Label>
              <Select
                value={servingUnit}
                onValueChange={(v) => setValue("servingUnit", v as "g" | "ml")}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="g">g</SelectItem>
                  <SelectItem value="ml">ml</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Dietary</Label>
              <Select
                value={dietaryType}
                onValueChange={(v) =>
                  setValue("dietaryType", v as CustomFoodFormValues["dietaryType"])
                }
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="vegetarian">Vegetarian</SelectItem>
                  <SelectItem value="vegan">Vegan</SelectItem>
                  <SelectItem value="eggetarian">Eggetarian</SelectItem>
                  <SelectItem value="non_vegetarian">Non-veg</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="cf-cal">Calories</Label>
              <Input id="cf-cal" type="number" step="0.1" {...register("calories", { valueAsNumber: true })} />
              {errors.calories && <p className="text-[11px] text-[#000000]">{errors.calories.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cf-pro">Protein (g)</Label>
              <Input id="cf-pro" type="number" step="0.1" {...register("protein", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cf-carb">Carbs (g)</Label>
              <Input id="cf-carb" type="number" step="0.1" {...register("carbs", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cf-fat">Fat (g)</Label>
              <Input id="cf-fat" type="number" step="0.1" {...register("fat", { valueAsNumber: true })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cf-fib">Fiber (g, optional)</Label>
              <Input
                id="cf-fib"
                type="number"
                step="0.1"
                {...register("fiber", {
                  setValueAs: (v) => (v === "" || v === null ? undefined : Number(v)),
                })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cf-sug">Sugar (g, optional)</Label>
              <Input
                id="cf-sug"
                type="number"
                step="0.1"
                {...register("sugar", {
                  setValueAs: (v) => (v === "" || v === null ? undefined : Number(v)),
                })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cf-allergens">Allergens (optional, comma-separated)</Label>
            <Input
              id="cf-allergens"
              placeholder="e.g. dairy, peanuts, soy"
              {...register("allergensText")}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingFood ? "Save Changes" : "Save Custom Food"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
