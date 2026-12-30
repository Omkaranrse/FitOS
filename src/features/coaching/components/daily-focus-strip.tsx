"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Circle } from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { Badge } from "@/components/ui/badge";
import { useWellness } from "@/features/wellness/wellness-provider";
import type { DailyActionItem } from "@/lib/coaching/types";

export function DailyFocusStrip() {
  const { sessionUser, todayDateKey } = useWellness();
  const [actions, setActions] = useState<DailyActionItem[]>([]);

  useEffect(() => {
    if (!sessionUser) return;
    let active = true;
    void fetch(`/api/coaching/daily?dateKey=${encodeURIComponent(todayDateKey)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { actionPlan?: DailyActionItem[] } | null) => {
        if (active && data?.actionPlan) setActions(data.actionPlan.slice(0, 5));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [sessionUser, todayDateKey]);

  if (!sessionUser || actions.length === 0) return null;

  return (
    <GlassCard className="mb-5 p-4" animate={false}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.09em] text-[#000000]">
            Today&apos;s Action Plan
          </p>
          <Badge variant="subtle" className="tabular-nums">
            {actions.filter((a) => a.completed).length}/{actions.length} done
          </Badge>
        </div>
        <div className="flex items-center gap-3 text-xs font-medium text-[#000000]">
          <Link href="/habits" className="hover:underline">
            Habits
          </Link>
          <Link href="/goals" className="hover:underline">
            Goals
          </Link>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {actions.map((item) => (
          <Link
            key={item.id}
            href={item.destination}
            className="flex items-start gap-2 rounded-2xl border border-[#000000] bg-[#FFFFFF] p-2.5 transition-colors hover:bg-[#FFFFFF]"
          >
            {item.completed ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#000000]" />
            ) : (
              <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#000000]" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#000000]">{item.title}</p>
              <p className="truncate text-[10.5px] text-[#000000]">{item.subtitle}</p>
            </div>
            <ArrowUpRight className="h-3 w-3 shrink-0 text-[#000000]" />
          </Link>
        ))}
      </div>
    </GlassCard>
  );
}
