"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { useWellness } from "@/features/wellness/wellness-provider";
import { GOAL_LABELS } from "@/features/profile/labels";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/utils";

export function PersonalizedStatusBanner() {
  const { userProfile, onboardingCompleted, hydrated } = useWellness();

  if (!hydrated) return null;

  if (!onboardingCompleted || !userProfile) {
    return (
      <div className="mb-5 flex flex-col gap-3 rounded-[22px] border border-[#000000] bg-[#FFFFFF] via-white p-4  sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#000000] text-[#FFFFFF]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#000000]">
              Personalize your FitOS targets
            </p>
            <p className="mt-0.5 text-xs text-[#000000]">
              Currently showing demo baseline targets. Complete the 2-minute onboarding to
              calculate your BMI, BMR, TDEE, calories, macros, hydration, and step goals.
            </p>
          </div>
        </div>
        <Button asChild size="sm" className="shrink-0 self-start sm:self-center">
          <Link href="/onboarding">
            Start Onboarding
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>
    );
  }

  const t = userProfile.calculatedTargets;
  const goalTitle = GOAL_LABELS[userProfile.goals.primaryGoal].title;

  return (
    <div className="mb-5 flex flex-col gap-3 rounded-[22px] border border-[#000000] bg-[#FFFFFF] via-white p-4  lg:flex-row lg:items-center lg:justify-between lg:px-5">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFFFFF] text-[#000000]">
          <CheckCircle2 className="h-4 w-4" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold text-[#000000]">
              Personalized plan active · {goalTitle}
            </p>
            <Badge variant="outline" className="text-[10px]">
              Recommended targets vs local logs
            </Badge>
          </div>
          <p className="mt-1 text-[11.5px] text-[#000000] tabular-nums">
            BMI <strong className="text-[#000000]">{t.bmi}</strong> ({t.bmiCategory}) · Est. BMR{" "}
            <strong className="text-[#000000]">{formatNumber(t.estimatedBmr)}</strong> · Est. TDEE{" "}
            <strong className="text-[#000000]">{formatNumber(t.estimatedTdee)} kcal</strong> ·
            Dietary:{" "}
            <strong className="capitalize text-[#000000]">
              {userProfile.dietary.foodPreference.replace("_", " ")}
            </strong>
          </p>
        </div>
      </div>

      <Button asChild variant="outline" size="sm" className="shrink-0 self-start lg:self-center">
        <Link href="/onboarding">Edit Health Profile</Link>
      </Button>
    </div>
  );
}
