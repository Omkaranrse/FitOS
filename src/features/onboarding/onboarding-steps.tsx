"use client";

import React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const ONBOARDING_STEPS = [
  {
    id: "about",
    label: "About You",
    title: "Let's start with your baseline",
    description:
      "These details help FitOS estimate your resting energy needs accurately. Biological sex is optional.",
  },
  {
    id: "goal",
    label: "Your Goal",
    title: "What feels most important right now?",
    description:
      "Choose a primary direction. We keep recommendations conservative and sustainable.",
  },
  {
    id: "activity",
    label: "Activity",
    title: "Tell us about your weekly movement",
    description:
      "Your routine and training habits shape your estimated daily energy expenditure and step target.",
  },
  {
    id: "diet",
    label: "Nutrition",
    title: "How do you like to eat?",
    description:
      "Food preferences and restrictions will keep future meal plans tailored to your kitchen.",
  },
  {
    id: "taste",
    label: "Taste & Budget",
    title: "Cuisines & everyday budget",
    description:
      "Pick the flavors you enjoy most so recommendations feel practical and effortless.",
  },
  {
    id: "rhythm",
    label: "Daily Rhythm",
    title: "Schedule & health context",
    description:
      "Optional context to align sleep targets, workout timing, and thoughtful wellness guidance.",
  },
  {
    id: "review",
    label: "Review",
    title: "Your personalized starting plan",
    description:
      "Review your answers and calculated targets below before saving them to your local profile.",
  },
] as const;

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-[11.5px] font-medium text-[#000000]">{message}</p>;
}

export function ChoiceCard({
  selected,
  title,
  subtitle,
  onClick,
  compact = false,
}: {
  selected: boolean;
  title: string;
  subtitle?: string;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex w-full items-start justify-between gap-3 rounded-2xl border text-left transition-all duration-200 cursor-pointer",
        compact ? "px-3.5 py-2.5" : "p-4",
        selected
          ? "border-[#000000] bg-[#000000] text-[#FFFFFF] "
          : "border-[#000000] bg-[#FFFFFF] text-[#000000] hover:border-[#000000] hover:bg-[#FFFFFF]"
      )}
    >
      <div className="min-w-0">
        <p className={cn("font-semibold", compact ? "text-xs" : "text-sm")}>{title}</p>
        {subtitle ? (
          <p
            className={cn(
              "mt-0.5 text-xs leading-relaxed",
              selected ? "text-[#FFFFFF]" : "text-[#000000]"
            )}
          >
            {subtitle}
          </p>
        ) : null}
      </div>
      <span
        className={cn(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
          selected
            ? "border-[#FFFFFF] bg-[#FFFFFF] text-[#000000]"
            : "border-[#000000] bg-[#FFFFFF]"
        )}
      >
        {selected ? <Check className="h-3 w-3 stroke-[2.5]" /> : null}
      </span>
    </button>
  );
}
