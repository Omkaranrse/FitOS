import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center bg-[#FFFFFF] px-6 text-center">
      <div className="max-w-md rounded-3xl border border-[#000000] bg-[#FFFFFF] p-8 shadow-none">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#000000]">
          404 · Not Found
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[#000000]">
          This page doesn&apos;t exist
        </h1>
        <p className="mt-2 text-sm text-[#000000]">
          The route you requested could not be found. Head back to your wellness dashboard.
        </p>
        <div className="mt-6">
          <Button asChild>
            <Link href="/">Return to Overview</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
