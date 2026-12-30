"use client";

import React from "react";
import Link from "next/link";
import { Search, Trash2 } from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MealLogDialog } from "@/features/nutrition/components/meal-log-dialog";
import { EditMealQuantityDialog } from "@/features/nutrition/components/edit-meal-quantity-dialog";
import { MEAL_TYPE_META } from "@/features/nutrition/data/food-categories";
import { roundForDisplay } from "@/features/nutrition/services/nutrition-calculator";
import { useWellness } from "@/features/wellness/wellness-provider";

export function TodaysMealsCard() {
  const {
    todaysMealLogs,
    todayDateKey,
    updateLoggedMealQuantity,
    deleteLoggedMeal,
  } = useWellness();

  return (
    <GlassCard hover delay={0.22} className="lg:col-span-8">
      <SectionHeader
        title="Today's Logged Meals"
        subtitle={`${todaysMealLogs.length} real food entr${todaysMealLogs.length === 1 ? "y" : "ies"} logged`}
        action={
          <div className="flex items-center gap-2">
            <Link
              href="/nutrition"
              className="hidden sm:inline text-xs font-medium text-[#000000] hover:text-[#000000]"
            >
              Meal diary
            </Link>
            <MealLogDialog targetDateKey={todayDateKey} />
          </div>
        }
      />

      {todaysMealLogs.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#000000] bg-[#FFFFFF] px-6 py-10 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFFFFF] text-[#000000]">
            <Search className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#000000]">No meals logged today yet</p>
          <p className="mt-1 max-w-sm text-xs text-[#000000]">
            Search paneer, roti, dal, poha, soya, oats, and 100+ foods to start tracking real
            calories and macros against your target.
          </p>
          <div className="mt-4">
            <MealLogDialog
              targetDateKey={todayDateKey}
              trigger={<Button size="sm">Search & Log First Meal</Button>}
            />
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {todaysMealLogs.map((entry) => {
            const meta = MEAL_TYPE_META[entry.mealType];
            return (
              <div
                key={entry.id}
                className="group relative flex items-center gap-3.5 rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3 transition-all hover:bg-[#FFFFFF] hover:"
              >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#FFFFFF] ring-1 ring-[#000000]/[0.05]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={meta.thumbnail}
                    alt={entry.foodNameSnapshot}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="muted" className="capitalize text-[10px] py-0 px-2">
                      {entry.mealType}
                    </Badge>
                    {entry.isCustomFoodSnapshot && (
                      <Badge variant="sand" className="text-[9.5px] py-0 px-1.5">
                        Custom
                      </Badge>
                    )}
                    <span className="text-[10.5px] text-[#000000] tabular-nums">
                      {entry.timeLabel}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[13px] font-semibold text-[#000000]">
                    {entry.foodNameSnapshot}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#000000] tabular-nums">
                    <strong className="font-semibold text-[#000000]">
                      {roundForDisplay(entry.calories, 0)} kcal
                    </strong>{" "}
                    · {roundForDisplay(entry.quantityInGrams, 1)}g · P{" "}
                    {roundForDisplay(entry.protein, 1)}g
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <EditMealQuantityDialog entry={entry} onSave={updateLoggedMealQuantity} />
                  <button
                    type="button"
                    onClick={() => deleteLoggedMeal(entry.id)}
                    className="rounded-full p-1.5 text-[#000000] transition-all hover:bg-[#000000] hover:text-[#000000] cursor-pointer"
                    aria-label={`Remove ${entry.foodNameSnapshot}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}
