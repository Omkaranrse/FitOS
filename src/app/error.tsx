"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function RouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <div className="max-w-md rounded-3xl border border-[#000000] bg-[#FFFFFF] p-8 shadow-none ">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#000000]">
          FitOS
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[#000000]">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-[#000000]">
          We hit an unexpected issue loading this view. Your saved health records are safe.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button onClick={() => reset()}>Try again</Button>
          <Button asChild variant="outline">
            <Link href="/">Back to Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
