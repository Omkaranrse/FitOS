"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Moon } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { ProgressRing } from "@/components/shared/progress-ring";
import { SectionHeader } from "@/components/shared/section-header";
import { MockDataNotice } from "@/components/shared/mock-data-notice";
import { useWellness } from "@/features/wellness/wellness-provider";

export default function SleepPage() {
  const { state, latestSleep } = useWellness();
  const avgDuration = (
    state.sleepHistory.reduce((acc, d) => acc + d.durationHours, 0) /
    Math.max(1, state.sleepHistory.length)
  ).toFixed(1);

  const stageChartData = state.sleepHistory.map((d) => ({
    day: d.day,
    Deep: Number((d.deepMin / 60).toFixed(2)),
    REM: Number((d.remMin / 60).toFixed(2)),
    Light: Number((d.lightMin / 60).toFixed(2)),
  }));

  return (
    <AppShell>
      <div className="mb-6">
        <MockDataNotice className="mb-2" />
        <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
          Sleep & Recovery
        </h1>
        <p className="mt-1 text-sm text-[#000000]">
          Overnight architecture, circadian regularity, and HRV readiness.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <GlassCard className="lg:col-span-4 flex flex-col items-center justify-center text-center">
          <ProgressRing value={latestSleep.score} size={172} strokeWidth={13} color="#000000">
            <Moon className="h-4.5 w-4.5 text-[#000000]" />
            <span className="mt-1 text-3xl font-semibold text-[#000000] tabular-nums">
              {latestSleep.score}
            </span>
            <span className="text-[11px] uppercase tracking-[0.1em] text-[#000000]">
              Sleep Score
            </span>
          </ProgressRing>
          <p className="mt-4 text-sm font-semibold text-[#000000] tabular-nums">
            {latestSleep.bedtime} → {latestSleep.wakeTime}
          </p>
          <p className="mt-1 text-xs text-[#000000]">
            7-day average: <strong className="text-[#000000]">{avgDuration} hrs</strong> · HRV{" "}
            <strong className="text-[#000000]">{state.hrvMs} ms</strong>
          </p>
        </GlassCard>

        <GlassCard className="lg:col-span-8">
          <SectionHeader title="Sleep Stages (7 Days)" subtitle="Hours spent in Deep, REM, and Light sleep" />
          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 4" stroke="#000000" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#000000" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#000000" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: "16px",
                    border: "1px solid #FFFFFF",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="Deep" stackId="a" fill="#000000" radius={[0, 0, 4, 4]} maxBarSize={40} />
                <Bar dataKey="REM" stackId="a" fill="#000000" maxBarSize={40} />
                <Bar dataKey="Light" stackId="a" fill="#FFFFFF" radius={[10, 10, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-12">
          <SectionHeader title="Nightly Log" subtitle="Recent sleep regularity" />
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[...state.sleepHistory].reverse().slice(0, 4).map((d) => (
              <div
                key={d.date}
                className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-4"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#000000]">{d.day}</span>
                  <span className="rounded-full bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-semibold text-[#000000] tabular-nums">
                    Score {d.score}
                  </span>
                </div>
                <p className="mt-2 text-2xl font-semibold text-[#000000] tabular-nums">
                  {d.durationHours.toFixed(1)}h
                </p>
                <p className="mt-1 text-[11px] text-[#000000] tabular-nums">
                  {d.bedtime} – {d.wakeTime}
                </p>
                <p className="mt-2 text-[10.5px] text-[#000000] tabular-nums">
                  Deep {d.deepMin}m · REM {d.remMin}m · Light {d.lightMin}m
                </p>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </AppShell>
  );
}
