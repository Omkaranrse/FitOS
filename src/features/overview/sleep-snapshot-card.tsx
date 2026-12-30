"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Moon } from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { useWellness } from "@/features/wellness/wellness-provider";

export function SleepSnapshotCard() {
  const { latestSleep, state } = useWellness();
  const totalMin =
    latestSleep.deepMin + latestSleep.remMin + latestSleep.lightMin + latestSleep.awakeMin;

  const stages = [
    { label: "Deep", min: latestSleep.deepMin, color: "#000000" },
    { label: "REM", min: latestSleep.remMin, color: "#000000" },
    { label: "Light", min: latestSleep.lightMin, color: "#FFFFFF" },
    { label: "Awake", min: latestSleep.awakeMin, color: "#FFFFFF" },
  ];

  const hours = Math.floor(latestSleep.durationHours);
  const mins = Math.round((latestSleep.durationHours - hours) * 60);

  return (
    <GlassCard hover delay={0.25} className="lg:col-span-4 flex flex-col justify-between">
      <SectionHeader
        title="Sleep & Recovery"
        subtitle={`${latestSleep.bedtime} → ${latestSleep.wakeTime}`}
        action={
          <Link
            href="/sleep"
            className="inline-flex items-center gap-1 rounded-full bg-[#000000]/[0.05] px-2.5 py-1 text-[11px] font-medium text-[#000000] transition-colors hover:bg-[#FFFFFF]"
          >
            Sleep
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        }
      />

      <div className="mt-5 flex items-center justify-between">
        <div>
          <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-[#000000]">
            Last night
          </span>
          <p className="mt-1 text-[30px] font-semibold leading-none tracking-tight text-[#000000] tabular-nums">
            {hours}h {mins}m
          </p>
          <p className="mt-1.5 text-xs text-[#000000]">
            HRV <strong className="text-[#000000]">{state.hrvMs} ms</strong> · Score{" "}
            <strong className="text-[#000000]">{latestSleep.score}</strong>
          </p>
        </div>
        <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-[#FFFFFF] text-[#000000]">
          <Moon className="h-6 w-6 stroke-[1.7]" />
        </div>
      </div>

      {/* Stage bar */}
      <div className="mt-5">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#000000]/[0.06]">
          {stages.map((s) => (
            <div
              key={s.label}
              style={{
                width: `${(s.min / Math.max(1, totalMin)) * 100}%`,
                backgroundColor: s.color,
              }}
              title={`${s.label}: ${s.min} min`}
            />
          ))}
        </div>
        <div className="mt-3 grid grid-cols-4 gap-1 text-[11px]">
          {stages.map((s) => (
            <div key={s.label}>
              <div className="flex items-center gap-1 text-[#000000]">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                {s.label}
              </div>
              <p className="mt-0.5 font-semibold text-[#000000] tabular-nums">{s.min}m</p>
            </div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}
