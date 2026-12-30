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
import { addMealSchema, type AddMealFormValues } from "@/features/wellness/schemas";
import { useWellness } from "@/features/wellness/wellness-provider";
import type { MealCategory } from "@/features/wellness/types";

interface AddMealDialogProps {
  trigger?: React.ReactNode;
  defaultCategory?: MealCategory;
}

export function AddMealDialog({ trigger, defaultCategory = "dinner" }: AddMealDialogProps) {
  const [open, setOpen] = useState(false);
  const { addMeal } = useWellness();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<AddMealFormValues>({
    resolver: zodResolver(addMealSchema),
    defaultValues: {
      name: "",
      category: defaultCategory,
      time: "18:30",
      calories: 420,
      protein: 32,
      carbs: 38,
      fat: 14,
      notes: "",
    },
  });

  const category = useWatch({ control, name: "category" });

  const onSubmit = (values: AddMealFormValues) => {
    addMeal(values);
    reset({
      name: "",
      category: defaultCategory,
      time: "18:30",
      calories: 420,
      protein: 32,
      carbs: 38,
      fat: 14,
      notes: "",
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm">
            <Plus className="h-3.5 w-3.5" />
            Add Meal
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Log a meal</DialogTitle>
          <DialogDescription>
            Add a meal to today&apos;s local nutrition log. Totals update instantly.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="meal-name">Meal name</Label>
            <Input
              id="meal-name"
              placeholder="e.g. Seared Salmon & Avocado Greens"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-[11px] text-[#000000]">{errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={category}
                onValueChange={(v) => setValue("category", v as MealCategory)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="breakfast">Breakfast</SelectItem>
                  <SelectItem value="lunch">Lunch</SelectItem>
                  <SelectItem value="dinner">Dinner</SelectItem>
                  <SelectItem value="snack">Snack</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="meal-time">Time</Label>
              <Input id="meal-time" type="time" {...register("time")} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="meal-cal">Calories</Label>
              <Input id="meal-cal" type="number" {...register("calories", { valueAsNumber: true })} />
              {errors.calories && (
                <p className="text-[11px] text-[#000000]">{errors.calories.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="meal-pro">Protein (g)</Label>
              <Input id="meal-pro" type="number" {...register("protein", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="meal-carb">Carbs (g)</Label>
              <Input id="meal-carb" type="number" {...register("carbs", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="meal-fat">Fat (g)</Label>
              <Input id="meal-fat" type="number" {...register("fat", { valueAsNumber: true })} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="meal-notes">Notes (optional)</Label>
            <Input
              id="meal-notes"
              placeholder="Preparation details or ingredients"
              {...register("notes")}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Meal</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
