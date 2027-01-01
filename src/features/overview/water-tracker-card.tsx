"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Droplets, Plus, RotateCcw } from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { useWellness } from "@/features/wellness/wellness-provider";
import { useToast } from "@/components/shared/toast-provider";
import { formatMlToLiters } from "@/lib/utils";

export function WaterTrackerCard() {
  const { state, waterTotalMl, waterPct, addWater, undoLastWater } = useWellness();
  const { showToast } = useToast();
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

        {/* Animated blue water vessel */}
        <div className="relative h-22 w-15 shrink-0 overflow-hidden rounded-[20px] border border-[#000000] bg-[#FFFFFF]">
          <motion.div
            className="absolute right-0 bottom-0 left-0"
            initial={{ height: 0 }}
            animate={{ height: `${Math.min(100, Math.max(0, waterPct))}%` }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: "linear-gradient(180deg, #60A5FA 0%, #3B82F6 55%, #2563EB 100%)",
            }}
          >
            {/* Subtle animated surface wave */}
            <motion.svg
              viewBox="0 0 120 12"
              preserveAspectRatio="none"
              className="absolute -top-2.5 left-0 h-3 w-[200%]"
              animate={{ x: ["0%", "-50%"] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: "linear" }}
            >
              <path
                d="M0 6 Q 15 0, 30 6 T 60 6 T 90 6 T 120 6 V12 H0 Z"
                fill="#60A5FA"
              />
            </motion.svg>
          </motion.div>
          <div className="relative z-10 flex h-full w-full items-center justify-center">
            <Droplets
              className={
                waterPct > 55
                  ? "h-5 w-5 text-[#FFFFFF]"
                  : "h-5 w-5 text-[#2563EB]"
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
          onClick={() => {
            addWater(250, "Small Glass");
            showToast("Added 250 ml water");
          }}
          className="flex-1"
        >
          <Plus className="h-3.5 w-3.5" />
          250 ml
        </Button>
        <Button
          size="sm"
          variant="default"
          onClick={() => {
            addWater(500, "Water Bottle");
            showToast("Added 500 ml water");
          }}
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
