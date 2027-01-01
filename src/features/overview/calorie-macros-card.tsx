"use client";

import React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { ProgressRing } from "@/components/shared/progress-ring";
import { SectionHeader } from "@/components/shared/section-header";
import { useWellness } from "@/features/wellness/wellness-provider";
import { calculateCaloriesRemaining, calculatePercentage } from "@/lib/wellness-math";
import { formatNumber } from "@/lib/utils";

export function CalorieMacrosCard() {
  const { state, macroTotals, caloriePct } = useWellness();
  const remaining = calculateCaloriesRemaining(macroTotals.calories, state.goals.calories);

  const macros = [
    { label: "Protein", value: macroTotals.protein, goal: state.goals.proteinGrams },
    { label: "Carbs", value: macroTotals.carbs, goal: state.goals.carbsGrams },
    { label: "Healthy Fats", value: macroTotals.fat, goal: state.goals.fatGrams },
  ];

  return (
    <GlassCard hover delay={0.04} className="lg:col-span-5 flex flex-col justify-between">
      <SectionHeader
        title="Energy & Macros"
        subtitle={`Logged today vs ${formatNumber(state.goals.calories)} kcal target`}
        action={
          <Link
            href="/nutrition"
            className="inline-flex items-center gap-1 rounded-full border border-[#000000] px-2.5 py-1 text-[11px] font-medium text-[#000000] transition-colors hover:bg-[#000000] hover:text-[#FFFFFF]"
          >
            Details
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        }
      />

      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
        <div className="shrink-0">
          <ProgressRing
            value={caloriePct}
            size={160}
            strokeWidth={12}
            color="#000000"
            trackColor="#000000"
          >
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#000000]">
              Remaining
            </span>
            <span className="mt-1 text-[34px] font-light leading-none tracking-[-0.03em] text-[#000000] tabular-nums">
              {formatNumber(remaining)}
            </span>
            <span className="mt-1.5 text-[11px] text-[#000000] tabular-nums">
              {formatNumber(macroTotals.calories)} eaten
            </span>
          </ProgressRing>
        </div>

        <div className="w-full flex-1 space-y-4">
          {macros.map((macro) => {
            const pct = calculatePercentage(macro.value, macro.goal);
            return (
              <div key={macro.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium text-[#000000]">{macro.label}</span>
                  <span className="text-[#000000] tabular-nums">
                    <strong className="font-semibold">{Math.round(macro.value)}g</strong> / {macro.goal}g
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#000000] bg-[#FFFFFF]">
                  <motion.div
                    className="h-full rounded-full bg-[#000000]"
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </GlassCard>
  );
}
