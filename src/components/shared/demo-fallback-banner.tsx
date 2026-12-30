"use client";

import React from "react";
import { Info } from "lucide-react";

/**
 * High-contrast strict #000000 / #FFFFFF banner indicating that demo data is
 * being displayed because a backend request failed.
 */
export function DemoFallbackBanner({ message }: { message?: string }) {
  return (
    <div className="mb-4 flex items-center gap-2 rounded-[10px] border border-[#000000] bg-[#FFFFFF] px-3.5 py-2.5 text-xs text-[#000000]">
      <Info className="h-3.5 w-3.5 shrink-0 text-[#000000]" />
      <span>
        {message ?? "Backend unavailable — displaying demo preview data. No changes were lost."}
      </span>
    </div>
  );
}
