"use client";

import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWellness } from "@/features/wellness/wellness-provider";

export function MockDataNotice({ className }: { className?: string }) {
  const { onboardingCompleted, hydrated } = useWellness();
  const personalized = hydrated && onboardingCompleted;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-[#000000] bg-[#FFFFFF] px-3 py-1 text-[11px] font-medium text-[#000000] ",
        className
      )}
    >
      <Sparkles className="h-3 w-3 text-[#000000]" />
      <span>
        {personalized
          ? "Personalized targets · local logs & preview data"
          : "Mock preview data · stored locally"}
      </span>
    </div>
  );
}
