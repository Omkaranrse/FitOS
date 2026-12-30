"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { MealPlanGeneratorSettings } from "../types/meal-planner-types";
import type { UserHealthProfile } from "../../profile/types";

export function GeneratePlanDialog({
  profile,
  onGenerate,
}: {
  profile: UserHealthProfile | null;
  onGenerate: (settings: MealPlanGeneratorSettings) => void;
}) {
  const [open, setOpen] = useState(false);
  const [durationDays, setDurationDays] = useState<1 | 3 | 7>(7);
  const [mealsPerDay, setMealsPerDay] = useState<3 | 4>(4);
  const [foodPreference, setFoodPreference] = useState<
    MealPlanGeneratorSettings["foodPreference"]
  >(profile?.dietary.foodPreference ?? "vegetarian");
  const [excludeEggs, setExcludeEggs] = useState(
    profile?.dietary.eggsPreference === "no_eggs"
  );
  const [budget, setBudget] = useState<MealPlanGeneratorSettings["budget"]>(
    profile?.dietary.foodBudget ?? "moderate"
  );
  const [maxCookMinutes, setMaxCookMinutes] = useState(30);
  const [allowRepetition, setAllowRepetition] = useState(false);

  const handleConfirm = () => {
    onGenerate({
      durationDays,
      mealsPerDay,
      foodPreference,
      excludeEggs,
      preferredCuisines: profile?.dietary.cuisinePreferences ?? ["Indian"],
      maxCookMinutes,
      budget,
      allowRepetition,
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Sparkles className="h-4 w-4" />
          Generate Meal Plan
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Generate personalized plan</DialogTitle>
          <DialogDescription>
            Deterministic meal selection using your FitOS calorie/protein targets, allergies,
            and food preferences.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Duration</Label>
              <Select
                value={String(durationDays)}
                onValueChange={(v) => setDurationDays(Number(v) as 1 | 3 | 7)}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 day</SelectItem>
                  <SelectItem value="3">3 days</SelectItem>
                  <SelectItem value="7">7 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Meals per day</Label>
              <Select
                value={String(mealsPerDay)}
                onValueChange={(v) => setMealsPerDay(Number(v) as 3 | 4)}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 meals</SelectItem>
                  <SelectItem value="4">4 meals (+ snack)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Dietary preference</Label>
              <Select
                value={foodPreference}
                onValueChange={(v) =>
                  setFoodPreference(v as MealPlanGeneratorSettings["foodPreference"])
                }
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="vegetarian">Vegetarian</SelectItem>
                  <SelectItem value="vegan">Vegan</SelectItem>
                  <SelectItem value="non_vegetarian">Non-vegetarian</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Budget</Label>
              <Select
                value={budget}
                onValueChange={(v) => setBudget(v as MealPlanGeneratorSettings["budget"])}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="budget_friendly">Budget-friendly</SelectItem>
                  <SelectItem value="moderate">Moderate</SelectItem>
                  <SelectItem value="flexible">Flexible</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Max cooking time</Label>
            <Select
              value={String(maxCookMinutes)}
              onValueChange={(v) => setMaxCookMinutes(Number(v))}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="15">Under 15 min</SelectItem>
                <SelectItem value="25">Under 25 min</SelectItem>
                <SelectItem value="30">Under 30 min</SelectItem>
                <SelectItem value="45">Under 45 min</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between pt-1">
            <Label className="text-xs">Exclude eggs</Label>
            <Switch checked={excludeEggs} onCheckedChange={setExcludeEggs} />
          </div>
          <div className="flex items-center justify-between">
            <Label className="text-xs">Allow meal repetition</Label>
            <Switch checked={allowRepetition} onCheckedChange={setAllowRepetition} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleConfirm}>Generate Plan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
