"use client";

import React from "react";
import Link from "next/link";
import { Flame, Footprints, HeartPulse } from "lucide-react";
import { motion } from "framer-motion";
import { ProgressRing } from "@/components/shared/progress-ring";
import { useWellness } from "@/features/wellness/wellness-provider";
import { formatNumber } from "@/lib/utils";

/**
 * Inverted #000000 hero card creating strong visual rhythm on the Overview grid
 * without nested wireframe borders.
 */
export function StepsActivityCard() {
  const { state, stepsPct } = useWellness();

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="lg:col-span-3 flex flex-col justify-between rounded-[24px] border border-[#000000] bg-[#000000] p-6 text-[#FFFFFF]"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-[#FFFFFF]">
            Movement
          </h2>
          <p className="mt-0.5 text-xs text-[#FFFFFF]">Today&apos;s activity</p>
        </div>
        <Link
          href="/activity"
          className="text-[11px] font-medium text-[#FFFFFF] underline-offset-4 hover:underline"
        >
          Activity
        </Link>
      </div>

      <div className="my-5 flex flex-col items-center justify-center">
        <ProgressRing
          value={stepsPct}
          size={120}
          strokeWidth={10}
          color="#FFFFFF"
          trackColor="#FFFFFF"
        >
          <Footprints className="h-4 w-4 text-[#FFFFFF]" />
          <span className="mt-1 text-xl font-light leading-none tracking-[-0.02em] text-[#FFFFFF] tabular-nums">
            {formatNumber(state.stepsToday)}
          </span>
          <span className="mt-1 text-[10px] text-[#FFFFFF] tabular-nums">
            / {formatNumber(state.goals.steps)}
          </span>
        </ProgressRing>
      </div>

      <div className="grid grid-cols-2 divide-x divide-[#FFFFFF] border-t border-[#FFFFFF] pt-3.5">
        <div className="pr-3">
          <div className="flex items-center gap-1 text-[10px] uppercase tracking-[0.08em] text-[#FFFFFF]">
            <Flame className="h-3 w-3 text-[#FFFFFF]" />
            Active kcal
          </div>
          <p className="mt-1 text-lg font-light tracking-[-0.02em] text-[#FFFFFF] tabular-nums">
            {state.activeCaloriesBurned}
          </p>
        </div>
        <div className="pl-3">
          <div className="flex items-center gap-1 text-[10px] uppercase tracking-[0.08em] text-[#FFFFFF]">
            <HeartPulse className="h-3 w-3 text-[#FFFFFF]" />
            Resting HR
          </div>
          <p className="mt-1 text-lg font-light tracking-[-0.02em] text-[#FFFFFF] tabular-nums">
            {state.restingHeartRate} <span className="text-[10px]">bpm</span>
          </p>
        </div>
      </div>
    </motion.div>
  );
}
