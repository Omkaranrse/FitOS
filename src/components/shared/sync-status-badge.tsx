"use client";

import React from "react";
import { Cloud, CloudOff, HardDrive, Loader2, AlertCircle } from "lucide-react";
import { useWellness } from "@/features/wellness/wellness-provider";
import { getSyncLabel } from "@/lib/sync/sync-status";
import { cn } from "@/lib/utils";

export function SyncStatusBadge({ className }: { className?: string }) {
  const { syncStatus, hydrated } = useWellness();

  if (!hydrated) return null;

  const Icon =
    syncStatus.state === "syncing"
      ? Loader2
      : syncStatus.state === "synced"
        ? Cloud
        : syncStatus.state === "offline"
          ? CloudOff
          : syncStatus.state === "error"
            ? AlertCircle
            : HardDrive;

  return (
    <div
      title={syncStatus.errorMessage ?? getSyncLabel(syncStatus.state)}
      className={cn(
        "hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium  transition-colors",
        syncStatus.state === "synced"
          ? "border-[#FFFFFF] bg-[#FFFFFF] text-[#000000]"
          : syncStatus.state === "error" || syncStatus.state === "offline"
            ? "border-[#FFFFFF] bg-[#FFFFFF] text-[#000000]"
            : "border-[#000000] bg-[#FFFFFF] text-[#000000]",
        className
      )}
    >
      <Icon
        className={cn(
          "h-3 w-3",
          syncStatus.state === "syncing" && "animate-spin"
        )}
      />
      <span>{getSyncLabel(syncStatus.state)}</span>
    </div>
  );
}
