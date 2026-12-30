"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarDays, ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { MockDataNotice } from "@/components/shared/mock-data-notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWellness } from "@/features/wellness/wellness-provider";
import { NutritionSummary } from "@/features/nutrition/components/nutrition-summary";
import { MealLogDialog } from "@/features/nutrition/components/meal-log-dialog";
import { CustomFoodDialog } from "@/features/nutrition/components/custom-food-dialog";
import { MealSection } from "@/features/nutrition/components/meal-section";
import {
  formatLocalDateHeading,
  roundForDisplay,
  shiftLocalDateKey,
} from "@/features/nutrition/services/nutrition-calculator";
import {
  filterMealsByDate,
  getDailyTotalsForDate,
  groupMealsByType,
} from "@/features/nutrition/services/meal-service";
import type { MealType } from "@/features/nutrition/types/nutrition-types";
import { FOOD_CATALOG_COUNT } from "@/features/nutrition/data/food-catalog";

export default function NutritionPage() {
  const {
    state,
    mealLogs,
    customFoods,
    todayDateKey,
    updateLoggedMealQuantity,
    deleteLoggedMeal,
    duplicateLoggedMeal,
    deleteCustomFood,
  } = useWellness();

  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const activeDateKey = selectedDateKey ?? todayDateKey;

  const entriesForDate = useMemo(
    () => filterMealsByDate(mealLogs, activeDateKey),
    [mealLogs, activeDateKey]
  );

  const grouped = useMemo(() => groupMealsByType(entriesForDate), [entriesForDate]);

  const dailyTotals = useMemo(
    () => getDailyTotalsForDate(mealLogs, activeDateKey),
    [mealLogs, activeDateKey]
  );

  // Actual 7-day chart computed from real mealLogs ending on activeDateKey
  const weeklyChart = useMemo(() => {
    const days = [];
    for (let offset = -6; offset <= 0; offset++) {
      const dateKey = shiftLocalDateKey(activeDateKey, offset);
      const totals = getDailyTotalsForDate(mealLogs, dateKey);
      const [y, m, d] = dateKey.split("-").map(Number);
      const label = new Date(y, (m || 1) - 1, d || 1).toLocaleDateString("en-US", {
        weekday: "short",
      });
      days.push({
        day: label,
        consumed: Math.round(totals.calories),
        goal: state.goals.calories,
      });
    }
    return days;
  }, [activeDateKey, mealLogs, state.goals.calories]);

  const handleDeleteCustom = (foodId: string) => {
    setDeleteError(null);
    const result = deleteCustomFood(foodId);
    if (!result.ok && result.reason) {
      setDeleteError(result.reason);
    }
  };

  const mealTypes: MealType[] = ["breakfast", "lunch", "dinner", "snack"];

  return (
    <AppShell>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <MockDataNotice className="mb-2" />
          <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
            Nutrition & Meal Diary
          </h1>
          <p className="mt-1 text-sm text-[#000000]">
            {FOOD_CATALOG_COUNT} reference estimate foods + your custom entries. All totals
            are calculated deterministically from logged meals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CustomFoodDialog />
          <MealLogDialog targetDateKey={activeDateKey} />
        </div>
      </div>

      {/* Date navigation bar (meal history) */}
      <GlassCard className="mb-5 flex flex-wrap items-center justify-between gap-3 p-3 sm:px-5" animate={false}>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setSelectedDateKey(shiftLocalDateKey(activeDateKey, -1))}
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2 px-2">
            <CalendarDays className="h-4 w-4 text-[#000000]" />
            <span className="text-sm font-semibold text-[#000000]">
              {formatLocalDateHeading(activeDateKey)}
            </span>
            <span className="text-xs text-[#000000] tabular-nums">{activeDateKey}</span>
          </div>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setSelectedDateKey(shiftLocalDateKey(activeDateKey, 1))}
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {activeDateKey !== todayDateKey && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedDateKey(todayDateKey)}
            >
              Jump to Today
            </Button>
          )}
          <Badge variant="outline" className="tabular-nums">
            {dailyTotals.entryCount} logged item{dailyTotals.entryCount === 1 ? "" : "s"}
          </Badge>
        </div>
      </GlassCard>

      {/* Summary + 7-day real intake chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <NutritionSummary
          totals={dailyTotals}
          goals={state.goals}
          heading={`${formatLocalDateHeading(activeDateKey)}'s Balance`}
        />

        <GlassCard className="lg:col-span-7">
          <SectionHeader
            title="7-Day Logged Calories"
            subtitle="Computed directly from your meal history vs daily target"
          />
          <div className="mt-4 h-[215px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChart} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 4" stroke="#000000" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#000000" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#000000" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: "16px",
                    border: "1px solid #FFFFFF",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="consumed" name="Logged (kcal)" fill="#000000" radius={[10, 10, 4, 4]} maxBarSize={38} />
                <Bar dataKey="goal" name="Target (kcal)" fill="#FFFFFF" radius={[10, 10, 4, 4]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Grouped meal sections */}
        <div className="lg:col-span-12 grid grid-cols-1 gap-4 md:grid-cols-2">
          {mealTypes.map((type) => (
            <MealSection
              key={type}
              mealType={type}
              entries={grouped[type]}
              dateKey={activeDateKey}
              onUpdateQuantity={updateLoggedMealQuantity}
              onDuplicate={(id) => duplicateLoggedMeal(id, todayDateKey, type)}
              onDelete={deleteLoggedMeal}
            />
          ))}
        </div>

        {/* Custom foods management */}
        <GlassCard className="lg:col-span-12" animate={false}>
          <SectionHeader
            title="Your Custom Foods"
            subtitle="User-provided entries stored locally — never labeled as verified"
            action={<CustomFoodDialog />}
          />

          {deleteError && (
            <p className="mt-3 rounded-xl border border-[#FFFFFF] bg-[#FFFFFF] px-3 py-2 text-xs text-[#000000]">
              {deleteError}
            </p>
          )}

          {customFoods.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-[#000000] bg-[#FFFFFF] py-7 text-center text-xs text-[#000000]">
              No custom foods yet. Create one whenever an exact packaged label or homemade
              recipe is missing from the catalog.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {customFoods.map((food) => (
                <div
                  key={food.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-xs font-semibold text-[#000000]">{food.name}</p>
                      <Badge variant="sand" className="py-0 text-[9.5px]">
                        Custom
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#000000] tabular-nums">
                      {roundForDisplay(food.caloriesPer100g, 0)} kcal / 100{food.servingUnit === "ml" ? "ml" : "g"} · P{" "}
                      {roundForDisplay(food.proteinPer100g, 1)}g
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <CustomFoodDialog
                      editingFood={food}
                      trigger={
                        <button
                          type="button"
                          className="rounded-full p-1.5 text-[#000000] hover:bg-[#FFFFFF] cursor-pointer"
                          aria-label={`Edit ${food.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      }
                    />
                    <button
                      type="button"
                      onClick={() => handleDeleteCustom(food.id)}
                      className="rounded-full p-1.5 text-[#000000] hover:bg-[#000000] hover:text-[#000000] cursor-pointer"
                      aria-label={`Delete ${food.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </AppShell>
  );
}
