"use client";

import React from "react";
import Link from "next/link";
import {
  Line,
  LineChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award, Flame, Moon, Droplets, Footprints } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { ProgressRing } from "@/components/shared/progress-ring";
import { SectionHeader } from "@/components/shared/section-header";
import { MockDataNotice } from "@/components/shared/mock-data-notice";
import { useWellness } from "@/features/wellness/wellness-provider";
import { WeeklyReportSection } from "@/features/intelligence/components/weekly-report-section";
import { WeeklyCoachingCard } from "@/features/coaching/components/weekly-coaching-card";
import { calculatePercentage } from "@/lib/wellness-math";

export default function ProgressPage() {
  const { state, readinessScore, caloriePct, waterPct, stepsPct, latestSleep } = useWellness();

  const trendData = state.sleepHistory.map((d, i) => ({
    day: d.day,
    readiness: Math.min(98, Math.round(d.score * 0.65 + (22 + (i % 3) * 4))),
    sleepScore: d.score,
  }));

  const milestones = [
    { label: "12-day logging streak", sub: "Nutrition & hydration check-ins", icon: Flame },
    { label: "Sleep regularity 88%", sub: "Bedtime within 24 min window", icon: Moon },
    { label: "Hydration rhythm", sub: "5 of 7 days above 2.4 L", icon: Droplets },
    { label: "Movement baseline", sub: "Avg 9,590 daily steps this week", icon: Footprints },
  ];

  const pillars = [
    { label: "Nutrition", value: caloriePct },
    { label: "Hydration", value: waterPct },
    { label: "Movement", value: stepsPct },
    { label: "Sleep", value: calculatePercentage(latestSleep.durationHours, state.goals.sleepHours) },
  ];

  return (
    <AppShell>
      <div className="mb-6">
        <MockDataNotice className="mb-2" />
        <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
          Progress & Habits
        </h1>
        <p className="mt-1 text-sm text-[#000000]">
          Long-arc consistency across energy, hydration, activity, and sleep.{" "}
          <Link href="/predictions" className="font-medium text-[#000000] underline">
            Open Predictive Forecasts →
          </Link>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <GlassCard className="lg:col-span-5 flex flex-col items-center justify-center text-center">
          <ProgressRing value={readinessScore} size={172} strokeWidth={13} color="#000000">
            <Award className="h-4.5 w-4.5 text-[#000000]" />
            <span className="mt-1 text-3xl font-semibold text-[#000000] tabular-nums">
              {readinessScore}
            </span>
            <span className="text-[10px] uppercase tracking-[0.1em] text-[#000000]">
              Readiness Index
            </span>
          </ProgressRing>

          <div className="mt-6 grid w-full grid-cols-2 gap-3 text-left">
            {pillars.map((p) => (
              <div key={p.label} className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#000000]">{p.label}</span>
                  <span className="font-semibold text-[#000000] tabular-nums">{p.value}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#000000]">
                  <div
                    className="h-full rounded-full bg-[#000000]"
                    style={{ width: `${p.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-7">
          <SectionHeader
            title="Readiness vs Sleep Score"
            subtitle="7-day calm recovery trend"
          />
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 4" stroke="#000000" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#000000" }} axisLine={false} tickLine={false} />
                <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: "#000000" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: "16px",
                    border: "1px solid #FFFFFF",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="readiness"
                  name="Readiness"
                  stroke="#000000"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#000000" }}
                />
                <Line
                  type="monotone"
                  dataKey="sleepScore"
                  name="Sleep Score"
                  stroke="#000000"
                  strokeWidth={2.2}
                  strokeDasharray="4 4"
                  dot={{ r: 3, fill: "#000000" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <WeeklyCoachingCard />

        <WeeklyReportSection />

        <GlassCard className="lg:col-span-12">
          <SectionHeader title="Active Milestones" subtitle="Habit momentum markers" />
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {milestones.map((m) => {
              const Icon = m.icon;
              return (
                <div
                  key={m.label}
                  className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-4"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#FFFFFF] text-[#000000]">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[#000000]">{m.label}</p>
                  <p className="mt-1 text-xs text-[#000000]">{m.sub}</p>
                </div>
              );
            })}
          </div>
        </GlassCard>
      </div>
    </AppShell>
  );
}
