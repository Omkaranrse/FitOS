"use client";

import React from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MEAL_TYPE_META } from "../data/food-categories";
import type { MealLogEntry, MealType } from "../types/nutrition-types";
import { roundForDisplay } from "../services/nutrition-calculator";
import { MealLogDialog } from "./meal-log-dialog";
import { EditMealQuantityDialog } from "./edit-meal-quantity-dialog";

interface MealSectionProps {
  mealType: MealType;
  entries: MealLogEntry[];
  dateKey: string;
  onUpdateQuantity: (entryId: string, newGrams: number) => void;
  onDuplicate: (entryId: string) => void;
  onDelete: (entryId: string) => void;
}

export function MealSection({
  mealType,
  entries,
  dateKey,
  onUpdateQuantity,
  onDuplicate,
  onDelete,
}: MealSectionProps) {
  const meta = MEAL_TYPE_META[mealType];
  const sectionCalories = entries.reduce((sum, e) => sum + e.calories, 0);
  const sectionProtein = entries.reduce((sum, e) => sum + e.protein, 0);

  return (
    <GlassCard className="p-4 sm:p-5" animate={false}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-2xl bg-[#FFFFFF] ring-1 ring-[#000000]/[0.05]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={meta.thumbnail} alt={meta.label} className="h-full w-full object-cover" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#000000]">{meta.label}</h3>
            <p className="text-xs text-[#000000] tabular-nums">
              {entries.length === 0
                ? "Nothing logged yet"
                : `${roundForDisplay(sectionCalories, 0)} kcal · ${roundForDisplay(sectionProtein, 1)}g protein`}
            </p>
          </div>
        </div>

        <MealLogDialog
          defaultMealType={mealType}
          targetDateKey={dateKey}
          trigger={
            <Button variant="secondary" size="sm">
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          }
        />
      </div>

      {entries.length > 0 && (
        <div className="mt-3.5 space-y-2 border-t border-[#000000]/[0.06] pt-3">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#000000] bg-[#FFFFFF] px-3.5 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-[13px] font-semibold text-[#000000]">
                    {entry.foodNameSnapshot}
                  </p>
                  {entry.isCustomFoodSnapshot && (
                    <Badge variant="sand" className="py-0 text-[9.5px]">
                      Custom
                    </Badge>
                  )}
                  <span className="text-[10.5px] text-[#000000] tabular-nums">
                    {entry.timeLabel}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#000000] tabular-nums">
                  {roundForDisplay(entry.quantityInGrams, 1)}g ·{" "}
                  <strong className="text-[#000000]">
                    {roundForDisplay(entry.calories, 0)} kcal
                  </strong>{" "}
                  · P {roundForDisplay(entry.protein, 1)}g · C{" "}
                  {roundForDisplay(entry.carbohydrates, 1)}g · F{" "}
                  {roundForDisplay(entry.fat, 1)}g
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <EditMealQuantityDialog entry={entry} onSave={onUpdateQuantity} />
                <button
                  type="button"
                  onClick={() => onDuplicate(entry.id)}
                  className="rounded-full p-1.5 text-[#000000] transition-colors hover:bg-[#FFFFFF] hover:text-[#000000] cursor-pointer"
                  aria-label={`Duplicate ${entry.foodNameSnapshot}`}
                  title="Duplicate entry to today"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(entry.id)}
                  className="rounded-full p-1.5 text-[#000000] transition-colors hover:bg-[#000000] hover:text-[#000000] cursor-pointer"
                  aria-label={`Delete ${entry.foodNameSnapshot}`}
                  title="Delete entry"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}
