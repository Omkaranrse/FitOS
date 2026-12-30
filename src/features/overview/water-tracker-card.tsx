"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Droplets, Plus, RotateCcw } from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { useWellness } from "@/features/wellness/wellness-provider";
import { formatMlToLiters } from "@/lib/utils";

export function WaterTrackerCard() {
  const { state, waterTotalMl, waterPct, addWater, undoLastWater } = useWellness();
  const remaining = Math.max(0, state.goals.waterMl - waterTotalMl);

  return (
    <GlassCard hover delay={0.08} className="lg:col-span-4 flex flex-col justify-between">
      <SectionHeader
        title="Hydration"
        subtitle={`Goal · ${formatMlToLiters(state.goals.waterMl)}`}
        action={
          <Link
            href="/water"
            className="text-[11px] font-medium text-[#000000] hover:text-[#000000] transition-colors"
          >
            View log
          </Link>
        }
      />

      <div className="mt-4 flex items-center justify-between gap-4">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[32px] font-semibold leading-none tracking-tight text-[#000000] tabular-nums">
              {formatMlToLiters(waterTotalMl)}
            </span>
            <span className="text-xs font-medium text-[#000000] tabular-nums">
              ({waterPct}%)
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#000000]">
            {remaining > 0
              ? `${formatMlToLiters(remaining)} remaining today`
              : "Daily hydration goal reached"}
          </p>
        </div>

        {/* Soft glass water vessel */}
        <div className="relative h-22 w-15 shrink-0 overflow-hidden rounded-[20px] border border-[#000000] bg-[#FFFFFF] shadow-inner">
          <motion.div
            className="absolute right-0 bottom-0 left-0 bg-[#FFFFFF] "
            initial={{ height: 0 }}
            animate={{ height: `${waterPct}%` }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          />
          <div className="relative z-10 flex h-full w-full items-center justify-center">
            <Droplets
              className={
                waterPct > 55
                  ? "h-5 w-5 text-[#FFFFFF] drop-shadow-none"
                  : "h-5 w-5 text-[#000000]"
              }
            />
          </div>
        </div>
      </div>

      {/* Quick add buttons */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => addWater(250, "Small Glass")}
          className="flex-1"
        >
          <Plus className="h-3.5 w-3.5" />
          250 ml
        </Button>
        <Button
          size="sm"
          variant="default"
          onClick={() => addWater(500, "Water Bottle")}
          className="flex-1"
        >
          <Plus className="h-3.5 w-3.5" />
          500 ml
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          onClick={undoLastWater}
          disabled={state.waterLogs.length === 0}
          aria-label="Undo last water entry"
          title="Undo last entry"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
      </div>
    </GlassCard>
  );
}
