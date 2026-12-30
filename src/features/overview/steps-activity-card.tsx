"use client";

import React from "react";
import Link from "next/link";
import { Flame, Footprints, HeartPulse } from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { ProgressRing } from "@/components/shared/progress-ring";
import { SectionHeader } from "@/components/shared/section-header";
import { useWellness } from "@/features/wellness/wellness-provider";
import { formatNumber } from "@/lib/utils";

export function StepsActivityCard() {
  const { state, stepsPct } = useWellness();

  return (
    <GlassCard hover delay={0.12} className="lg:col-span-3 flex flex-col justify-between">
      <SectionHeader
        title="Movement"
        subtitle="Today's activity"
        action={
          <Link
            href="/activity"
            className="text-[11px] font-medium text-[#000000] hover:text-[#000000] transition-colors"
          >
            Activity
          </Link>
        }
      />

      <div className="mt-4 flex flex-col items-center justify-center">
        <ProgressRing
          value={stepsPct}
          size={112}
          strokeWidth={10}
          color="#000000"
          trackColor="#FFFFFF"
        >
          <Footprints className="h-4 w-4 text-[#000000]" />
          <span className="mt-1 text-lg font-semibold leading-none text-[#000000] tabular-nums">
            {formatNumber(state.stepsToday)}
          </span>
          <span className="mt-0.5 text-[10px] text-[#000000] tabular-nums">
            / {formatNumber(state.goals.steps)}
          </span>
        </ProgressRing>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] px-3 py-2">
          <div className="flex items-center gap-1 text-[10px] font-medium text-[#000000]">
            <Flame className="h-3 w-3 text-[#FFFFFF]" />
            Active kcal
          </div>
          <p className="mt-0.5 text-sm font-semibold text-[#000000] tabular-nums">
            {state.activeCaloriesBurned}
          </p>
        </div>
        <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] px-3 py-2">
          <div className="flex items-center gap-1 text-[10px] font-medium text-[#000000]">
            <HeartPulse className="h-3 w-3 text-[#000000]" />
            Resting HR
          </div>
          <p className="mt-0.5 text-sm font-semibold text-[#000000] tabular-nums">
            {state.restingHeartRate} bpm
          </p>
        </div>
      </div>
    </GlassCard>
  );
}
