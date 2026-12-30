"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { useWellness } from "@/features/wellness/wellness-provider";
import type { DateRangeKey } from "@/features/wellness/types";
import { calculateWeightDelta, filterWeightByRange } from "@/lib/wellness-math";
import { cn, formatWeight } from "@/lib/utils";

const RANGES: DateRangeKey[] = ["7D", "30D", "90D", "1Y"];

export function WeightChartCard() {
  const { state, latestWeightKg } = useWellness();
  const [range, setRange] = useState<DateRangeKey>("30D");

  const unit = state.profile.unitSystem;

  const filtered = useMemo(
    () => filterWeightByRange(state.weightHistory, range),
    [state.weightHistory, range]
  );

  const deltaKg = useMemo(() => calculateWeightDelta(filtered), [filtered]);

  const chartData = useMemo(
    () =>
      filtered.map((entry) => ({
        ...entry,
        displayWeight:
          unit === "imperial"
            ? Number((entry.weightKg * 2.20462).toFixed(1))
            : entry.weightKg,
      })),
    [filtered, unit]
  );

  const weights = chartData.map((d) => d.displayWeight);
  const minVal = weights.length ? Math.floor(Math.min(...weights) - 0.8) : 65;
  const maxVal = weights.length ? Math.ceil(Math.max(...weights) + 0.8) : 78;

  const formattedDelta =
    unit === "imperial"
      ? `${deltaKg > 0 ? "+" : ""}${(deltaKg * 2.20462).toFixed(1)} lb`
      : `${deltaKg > 0 ? "+" : ""}${deltaKg.toFixed(1)} kg`;

  return (
    <GlassCard hover delay={0.14} className="lg:col-span-8 flex flex-col">
      <SectionHeader
        title="Weight Trend"
        subtitle={`Target ${formatWeight(state.goals.targetWeightKg, unit)} · Smooth rolling check-ins`}
        action={
          <div className="flex items-center gap-1 rounded-full border border-[#000000]/[0.08] bg-[#FFFFFF] p-1">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer",
                  range === r
                    ? "bg-[#000000] text-[#FFFFFF] shadow-none"
                    : "text-[#000000] hover:text-[#000000]"
                )}
              >
                {r}
              </button>
            ))}
          </div>
        }
      />

      <div className="mt-4 flex flex-wrap items-baseline gap-3">
        <span className="text-[30px] font-semibold tracking-tight text-[#000000] tabular-nums">
          {formatWeight(latestWeightKg, unit)}
        </span>
        <Badge variant={deltaKg <= 0 ? "default" : "sand"} className="tabular-nums">
          {formattedDelta} over {range}
        </Badge>
      </div>

      <div className="mt-4 h-[230px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="weightSageGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#000000" stopOpacity={0.38} />
                <stop offset="95%" stopColor="#FFFFFF" stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 4" stroke="#000000" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#000000" }}
              tickLine={false}
              axisLine={false}
              minTickGap={28}
            />
            <YAxis
              domain={[minVal, maxVal]}
              tick={{ fontSize: 11, fill: "#000000" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #FFFFFF",
                borderRadius: "16px",
                boxShadow: "0 12px 32px -10px #000000",
                fontSize: "12px",
                color: "#000000",
              }}
              formatter={(value: unknown) => [
                `${Number(value).toFixed(1)} ${unit === "imperial" ? "lb" : "kg"}`,
                "Weight",
              ]}
            />
            <Area
              type="monotone"
              dataKey="displayWeight"
              stroke="#000000"
              strokeWidth={2.25}
              fill="url(#weightSageGrad)"
              activeDot={{ r: 5, fill: "#000000", stroke: "#FFFFFF", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
