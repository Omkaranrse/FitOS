"use client";

import React from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * High-contrast strict #000000 / #FFFFFF banner indicating that demo data is
 * being displayed, with an optional CTA to sign in and start real tracking.
 */
export function DemoFallbackBanner({
  message,
  showSignIn = false,
}: {
  message?: string;
  showSignIn?: boolean;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 rounded-[10px] border border-[#000000] bg-[#FFFFFF] px-4 py-3 text-xs text-[#000000] sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2">
        <Info className="h-3.5 w-3.5 shrink-0 text-[#000000]" />
        <span>
          {message ??
            "Demo preview — explore how FitOS looks, then sign in to enter your details and start tracking."}
        </span>
      </div>
      {showSignIn && (
        <div className="flex shrink-0 items-center gap-2">
          <Button asChild size="sm">
            <Link href="/register">Start Tracking</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/login">Sign In</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
