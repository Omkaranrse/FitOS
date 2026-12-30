"use client";

import React from "react";
import { AlertCircle, Info, Pencil } from "lucide-react";
import type { CalculatedTargets, OnboardingFormData } from "@/features/profile/types";
import {
  ACTIVITY_LABELS,
  BUDGET_LABELS,
  EXPERIENCE_LABELS,
  FOOD_PREF_LABELS,
  GOAL_LABELS,
  SEX_LABELS,
  WORKOUT_TIMING_LABELS,
} from "@/features/profile/labels";
import { Badge } from "@/components/ui/badge";
import { formatMlToLiters, formatNumber } from "@/lib/utils";

interface OnboardingReviewProps {
  values: OnboardingFormData;
  targets: CalculatedTargets;
  onJumpToStep: (stepIndex: number) => void;
}

export function OnboardingReview({
  values,
  targets,
  onJumpToStep,
}: OnboardingReviewProps) {
  const sections = [
    {
      step: 0,
      title: "Personal & Measurements",
      rows: [
        ["Name", values.name],
        ["Age", `${values.age} years`],
        ["Height", `${values.heightCm} cm`],
        ["Weight", `${values.weightKg} kg`],
        ["Biological sex", SEX_LABELS[values.biologicalSex]],
      ],
    },
    {
      step: 1,
      title: "Goal & Pacing",
      rows: [
        ["Primary goal", GOAL_LABELS[values.primaryGoal].title],
        ["Target weight", `${values.targetWeightKg} kg`],
        [
          "Timeline",
          values.targetTimelineWeeks ? `${values.targetTimelineWeeks} weeks (optional)` : "Flexible",
        ],
      ],
    },
    {
      step: 2,
      title: "Activity & Training",
      rows: [
        ["Activity level", ACTIVITY_LABELS[values.activityLevel].title],
        ["Occupation", values.occupation],
        ["Workouts", `${values.workoutFrequencyPerWeek} days / week`],
        ["Experience", EXPERIENCE_LABELS[values.workoutExperience]],
      ],
    },
    {
      step: 3,
      title: "Dietary Profile",
      rows: [
        ["Preference", FOOD_PREF_LABELS[values.foodPreference]],
        [
          "Eggs",
          values.foodPreference === "vegan"
            ? "Excluded (vegan)"
            : values.eggsPreference === "eats_eggs"
              ? "Included"
              : "No eggs",
        ],
        ["Allergies", values.allergiesText || "None listed"],
        ["Restrictions", values.dietaryRestrictionsText || "None listed"],
      ],
    },
    {
      step: 4,
      title: "Taste & Budget",
      rows: [
        ["Cuisines", values.cuisinePreferences.join(", ")],
        ["Food budget", BUDGET_LABELS[values.foodBudget].title],
      ],
    },
    {
      step: 5,
      title: "Daily Rhythm",
      rows: [
        ["Sleep window", `${values.sleepTime} → ${values.wakeUpTime}`],
        ["Schedule", values.workSchedule],
        ["Workout timing", WORKOUT_TIMING_LABELS[values.workoutTiming]],
        ["Health notes", values.healthConditionsText || "None listed"],
      ],
    },
  ];

  return (
    <div className="space-y-5">
      {/* Live calculated targets summary */}
      <div className="rounded-3xl border border-[#000000] bg-[#FFFFFF] via-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#000000]">
              Estimated Daily Targets
            </p>
            <p className="mt-0.5 text-xs text-[#000000]">
              Calculated deterministically from your profile inputs
            </p>
          </div>
          <Badge variant="forest" className="tabular-nums">
            BMI {targets.bmi} · {targets.bmiCategory}
          </Badge>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
            <p className="text-[11px] text-[#000000]">Calories</p>
            <p className="mt-0.5 text-xl font-semibold text-[#000000] tabular-nums">
              {formatNumber(targets.targetCalories)}
            </p>
            <p className="text-[10px] text-[#000000]">kcal / day</p>
          </div>
          <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
            <p className="text-[11px] text-[#000000]">Protein</p>
            <p className="mt-0.5 text-xl font-semibold text-[#000000] tabular-nums">
              {targets.proteinGrams}g
            </p>
            <p className="text-[10px] text-[#000000]">
              C {targets.carbsGrams}g · F {targets.fatGrams}g
            </p>
          </div>
          <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
            <p className="text-[11px] text-[#000000]">Hydration</p>
            <p className="mt-0.5 text-xl font-semibold text-[#000000] tabular-nums">
              {formatMlToLiters(targets.waterMl)}
            </p>
            <p className="text-[10px] text-[#000000]">daily fluid guide</p>
          </div>
          <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
            <p className="text-[11px] text-[#000000]">Movement</p>
            <p className="mt-0.5 text-xl font-semibold text-[#000000] tabular-nums">
              {formatNumber(targets.dailySteps)}
            </p>
            <p className="text-[10px] text-[#000000]">steps · {targets.sleepHours}h sleep</p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-3 text-[11.5px] text-[#000000] tabular-nums">
          <span>Est. BMR: <strong>{formatNumber(targets.estimatedBmr)} kcal</strong></span>
          <span>·</span>
          <span>Est. TDEE: <strong>{formatNumber(targets.estimatedTdee)} kcal</strong></span>
          <span>·</span>
          <span>
            Est. pace:{" "}
            <strong>
              {targets.weeklyRateKg === 0
                ? "Maintenance"
                : `${targets.weeklyRateKg > 0 ? "+" : ""}${targets.weeklyRateKg} kg / wk`}
            </strong>
          </span>
        </div>
      </div>

      {/* Safety guardrails */}
      {targets.safetyNotes.length > 0 && (
        <div className="rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] p-4 text-xs text-[#000000]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#000000]" />
            <div className="space-y-1">
              <p className="font-semibold">Safe pacing adjustment applied</p>
              {targets.safetyNotes.map((note) => (
                <p key={note} className="leading-relaxed">
                  {note}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Review cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {sections.map((section) => (
          <div
            key={section.title}
            className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-4"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-xs font-semibold text-[#000000]">{section.title}</p>
              <button
                type="button"
                onClick={() => onJumpToStep(section.step)}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-[#000000] transition-colors hover:bg-[#FFFFFF] hover:text-[#000000] cursor-pointer"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </button>
            </div>
            <dl className="space-y-1.5 text-xs">
              {section.rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3">
                  <dt className="text-[#000000] shrink-0">{label}</dt>
                  <dd className="text-right font-medium text-[#000000] truncate">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      {/* Assumptions & non-medical disclaimer */}
      <div className="rounded-2xl border border-[#000000]/[0.08] bg-[#FFFFFF] p-4 text-[11.5px] text-[#000000]">
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#000000]" />
          <div className="space-y-1">
            <p className="font-semibold text-[#000000]">Assumptions & disclaimer</p>
            <ul className="list-disc space-y-0.5 pl-4 leading-relaxed">
              {targets.assumptions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="pt-1 text-[#000000]">
              Saved locally in your browser for this milestone (no account or cloud backend yet).
              Not medical advice.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
