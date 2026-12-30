"use client";

import React from "react";
import { motion } from "framer-motion";
import { GlassCard } from "@/components/shared/glass-card";
import { ProgressRing } from "@/components/shared/progress-ring";
import { SectionHeader } from "@/components/shared/section-header";
import type { DailyNutritionTotals } from "../types/nutrition-types";
import type { WellnessGoals } from "@/features/wellness/types";
import { calculatePercentage } from "@/lib/wellness-math";
import { roundForDisplay } from "../services/nutrition-calculator";
import { formatNumber } from "@/lib/utils";

interface NutritionSummaryProps {
  totals: DailyNutritionTotals;
  goals: WellnessGoals;
  heading?: string;
}

export function NutritionSummary({
  totals,
  goals,
  heading = "Daily Nutrition",
}: NutritionSummaryProps) {
  const caloriePct = calculatePercentage(totals.calories, goals.calories);
  const remaining = Math.max(0, Math.round(goals.calories - totals.calories));

  const macros = [
    {
      label: "Protein",
      value: totals.protein,
      target: goals.proteinGrams,
      color: "#000000",
      track: "#000000",
    },
    {
      label: "Carbohydrates",
      value: totals.carbohydrates,
      target: goals.carbsGrams,
      color: "#000000",
      track: "#FFFFFF",
    },
    {
      label: "Fat",
      value: totals.fat,
      target: goals.fatGrams,
      color: "#FFFFFF",
      track: "#FFFFFF",
    },
  ];

  return (
    <GlassCard className="lg:col-span-5 flex flex-col justify-between">
      <SectionHeader
        title={heading}
        subtitle={`Actual logged vs target (${formatNumber(goals.calories)} kcal)`}
      />

      <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
        <ProgressRing value={caloriePct} size={148} strokeWidth={12} color="#000000">
          <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#000000]">
            Remaining
          </span>
          <span className="mt-0.5 text-2xl font-semibold text-[#000000] tabular-nums">
            {formatNumber(remaining)}
          </span>
          <span className="text-[11px] text-[#000000] tabular-nums">
            {formatNumber(Math.round(totals.calories))} logged
          </span>
        </ProgressRing>

        <div className="w-full flex-1 space-y-3">
          {macros.map((m) => {
            const pct = calculatePercentage(m.value, m.target);
            return (
              <div key={m.label} className="space-y-1">
                <div className="flex justify-between text-xs tabular-nums">
                  <span className="font-medium text-[#000000]">{m.label}</span>
                  <span className="text-[#000000]">
                    <strong className="text-[#000000]">{roundForDisplay(m.value, 1)}g</strong> /{" "}
                    {m.target}g
                  </span>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: m.track }}
                >
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: m.color }}
                    initial={false}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            );
          })}
          <p className="pt-1 text-[11px] text-[#000000] tabular-nums">
            Fiber logged: <strong className="text-[#000000]">{roundForDisplay(totals.fiber, 1)}g</strong>{" "}
            · Sugar: <strong className="text-[#000000]">{roundForDisplay(totals.sugar, 1)}g</strong>
          </p>
        </div>
      </div>
    </GlassCard>
  );
}
