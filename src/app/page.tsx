"use client";

import React from "react";
import { motion } from "framer-motion";
import { Droplets } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { MockDataNotice } from "@/components/shared/mock-data-notice";
import { PersonalizedStatusBanner } from "@/components/shared/personalized-status-banner";
import { DailyFocusStrip } from "@/features/coaching/components/daily-focus-strip";
import { Button } from "@/components/ui/button";
import { MealLogDialog } from "@/features/nutrition/components/meal-log-dialog";
import { useWellness } from "@/features/wellness/wellness-provider";
import { useToast } from "@/components/shared/toast-provider";
import { getGreeting } from "@/lib/utils";
import { CalorieMacrosCard } from "@/features/overview/calorie-macros-card";
import { WaterTrackerCard } from "@/features/overview/water-tracker-card";
import { StepsActivityCard } from "@/features/overview/steps-activity-card";
import { WeightChartCard } from "@/features/overview/weight-chart-card";
import { InsightsCard } from "@/features/overview/insights-card";
import { TodaysMealsCard } from "@/features/overview/todays-meals-card";
import { SleepSnapshotCard } from "@/features/overview/sleep-snapshot-card";

export default function OverviewPage() {
  const { state, addWater } = useWellness();
  const { showToast } = useToast();
  const greeting = getGreeting();

  return (
    <AppShell>
      {/* Hero greeting */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <MockDataNotice className="mb-2.5" />
          <h1 className="text-[28px] font-semibold tracking-tight text-[#000000] sm:text-[34px]">
            {greeting}, {state.profile.name}
          </h1>
          <p className="mt-1 max-w-xl text-sm text-[#000000]">
            {state.profile.weeklyFocus}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="default"
            onClick={() => {
              addWater(250, "Quick Glass");
              showToast("Added 250 ml water");
            }}
          >
            <Droplets className="h-4 w-4 text-[#000000]" />
            +250 ml Water
          </Button>
          <MealLogDialog />
        </div>
      </motion.div>

      {/* Onboarding / personalized target summary */}
      <PersonalizedStatusBanner />

      {/* Today's Action Plan (authenticated users with active habits/actions) */}
      <DailyFocusStrip />

      {/* Bento Dashboard Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <CalorieMacrosCard />
        <WaterTrackerCard />
        <StepsActivityCard />

        <WeightChartCard />
        <InsightsCard />

        <TodaysMealsCard />
        <SleepSnapshotCard />
      </div>
    </AppShell>
  );
}
