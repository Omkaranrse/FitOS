"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { shiftLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { useWellness } from "@/features/wellness/wellness-provider";
import { DEMO_WEEKLY_REPORT } from "@/lib/demo-fallback";
import type { WeeklyHealthReport } from "@/lib/intelligence/types";

function formatPctDelta(value: number | null): string {
  if (value === null) return "N/A";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value}%`;
}

export function WeeklyReportSection() {
  const { sessionUser, todayDateKey } = useWellness();
  const [weekEndKey, setWeekEndKey] = useState(todayDateKey);
  const [report, setReport] = useState<WeeklyHealthReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWeekly = useCallback(async () => {
    if (!sessionUser) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/intelligence/weekly?weekEndKey=${encodeURIComponent(weekEndKey)}`
      );
      const data = (await res.json().catch(() => ({}))) as {
        report?: WeeklyHealthReport;
        error?: string;
      };
      if (!res.ok || !data.report) {
        setReport(DEMO_WEEKLY_REPORT);
        setError("Backend unavailable — showing demo preview weekly report.");
        return;
      }
      setReport(data.report);
    } catch {
      setReport(DEMO_WEEKLY_REPORT);
      setError("Network error — showing demo preview weekly report.");
    } finally {
      setLoading(false);
    }
  }, [sessionUser, weekEndKey]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (!sessionUser) {
        setReport(null);
        return;
      }
      void loadWeekly();
    }, 0);
    return () => window.clearTimeout(id);
  }, [sessionUser, loadWeekly]);

  if (!sessionUser) return null;

  return (
    <GlassCard className="lg:col-span-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeader
          title="Weekly Health Report"
          subtitle={
            report
              ? `${report.weekStartKey} to ${report.weekEndKey} · compared with previous 7 days`
              : "7-day deterministic analytics from your PostgreSQL logs"
          }
        />
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setWeekEndKey((prev) => shiftLocalDateKey(prev, -7))}
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={weekEndKey >= todayDateKey}
            onClick={() => setWeekEndKey(todayDateKey)}
          >
            Current Week
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            disabled={weekEndKey >= todayDateKey}
            onClick={() =>
              setWeekEndKey((prev) => {
                const next = shiftLocalDateKey(prev, 7);
                return next > todayDateKey ? todayDateKey : next;
              })
            }
            aria-label="Next week"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {loading && !report && (
        <div className="mt-6 flex items-center justify-center gap-2 py-8 text-xs text-[#000000]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Computing 7-day health report...</span>
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#FFFFFF] bg-[#FFFFFF] px-3 py-2 text-xs text-[#000000]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {report && (
        <div className="mt-5 space-y-5">
          {/* KPI strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3.5">
              <p className="text-[11px] text-[#000000]">Avg Calories</p>
              <p className="mt-1 text-lg font-semibold text-[#000000] tabular-nums">
                {report.currentPeriod.avgDailyCalories !== null
                  ? `${report.currentPeriod.avgDailyCalories} kcal`
                  : "No data"}
              </p>
              <p className="mt-0.5 text-[10px] text-[#000000]">
                {report.currentPeriod.nutritionDaysLogged}/7 days · Δ{" "}
                {formatPctDelta(report.comparisons.caloriesPctChange)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3.5">
              <p className="text-[11px] text-[#000000]">Avg Protein</p>
              <p className="mt-1 text-lg font-semibold text-[#000000] tabular-nums">
                {report.currentPeriod.avgDailyProteinGrams !== null
                  ? `${report.currentPeriod.avgDailyProteinGrams} g`
                  : "No data"}
              </p>
              <p className="mt-0.5 text-[10px] text-[#000000]">
                {report.currentPeriod.proteinTargetHitDays} target hit days · Δ{" "}
                {formatPctDelta(report.comparisons.proteinPctChange)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3.5">
              <p className="text-[11px] text-[#000000]">Avg Hydration</p>
              <p className="mt-1 text-lg font-semibold text-[#000000] tabular-nums">
                {report.currentPeriod.avgDailyWaterMl !== null
                  ? `${report.currentPeriod.avgDailyWaterMl} ml`
                  : "No data"}
              </p>
              <p className="mt-0.5 text-[10px] text-[#000000]">
                {report.currentPeriod.hydrationDaysLogged}/7 days · Δ{" "}
                {formatPctDelta(report.comparisons.waterPctChange)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3.5">
              <p className="text-[11px] text-[#000000]">Workouts & Sleep</p>
              <p className="mt-1 text-lg font-semibold text-[#000000] tabular-nums">
                {report.currentPeriod.workoutsCount} ·{" "}
                {report.currentPeriod.avgSleepHours !== null
                  ? `${report.currentPeriod.avgSleepHours} h`
                  : "No sleep"}
              </p>
              <p className="mt-0.5 text-[10px] text-[#000000]">
                {report.currentPeriod.totalWorkoutMinutes} active min ·{" "}
                {report.currentPeriod.sleepDaysLogged}/7 nights
              </p>
            </div>
          </div>

          {/* 7-day Calories Chart */}
          <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-4">
            <p className="text-xs font-semibold text-[#000000]">
              Logged Daily Calories (unlogged days left blank, not zero)
            </p>
            <div className="mt-3 h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.dailySeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 4" stroke="#000000" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#000000" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#000000" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) =>
                      val === null || val === undefined ? "No log" : `${val} kcal`
                    }
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderRadius: "14px",
                      border: "1px solid #FFFFFF",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="calories" fill="#000000" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Achievements + Recommendations */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold text-[#000000]">Achievements & Data Coverage</p>
              <div className="mt-2.5 space-y-1.5">
                {report.achievements.length > 0 ? (
                  report.achievements.map((item) => (
                    <div key={item} className="flex items-start gap-2 text-xs text-[#000000]">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#000000]" />
                      <span>{item}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#000000]">
                    Log more days this week to unlock streak achievements.
                  </p>
                )}
              </div>
              {report.dataGaps.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {report.dataGaps.map((gap) => (
                    <Badge key={gap} variant="subtle" className="text-[10px]">
                      {gap}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold text-[#000000]">Prioritized Recommendations</p>
              <div className="mt-2.5 space-y-2">
                {report.recommendations.length > 0 ? (
                  report.recommendations.map((rec) => (
                    <Link
                      key={rec.id}
                      href={rec.destination}
                      className="flex items-start justify-between gap-2 rounded-xl border border-[#000000] bg-[#FFFFFF] p-2.5 transition-colors hover:bg-[#FFFFFF]"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#000000]">{rec.title}</p>
                        <p className="mt-0.5 text-[11px] text-[#000000]">
                          {rec.recommendedAction ?? rec.factualSummary}
                        </p>
                      </div>
                      <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#000000]" />
                    </Link>
                  ))
                ) : (
                  <p className="text-xs text-[#000000]">
                    Your logged metrics look balanced this week. Keep checking in!
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </GlassCard>
  );
}
