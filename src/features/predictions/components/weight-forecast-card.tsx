"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ForecastHorizonDays, WeightForecast } from "@/lib/predictions/types";

const CONFIDENCE_LABELS: Record<WeightForecast["meta"]["confidence"], string> = {
  insufficient_data: "Insufficient data",
  low: "Low confidence",
  moderate: "Moderate confidence",
  higher: "Higher confidence",
};

export function WeightForecastCard({ forecast }: { forecast: WeightForecast }) {
  const [horizon, setHorizon] = useState<ForecastHorizonDays>(30);

  const chartData = useMemo(() => {
    const hist = forecast.historical.slice(-14).map((p) => ({
      label: p.dateKey.slice(5),
      actual: p.weightKg,
      projected: null as number | null,
      band: null as [number, number] | null,
    }));
    const key = horizon === 7 ? "d7" : horizon === 30 ? "d30" : "d90";
    const proj = forecast.projections[key].map((p) => ({
      label: p.label,
      actual: null as number | null,
      projected: p.projectedKg,
      band: [p.lowKg, p.highKg] as [number, number],
    }));
    return [...hist, ...proj];
  }, [forecast, horizon]);

  const summaryKey = horizon === 7 ? "7d" : horizon === 30 ? "30d" : "90d";
  const horizonEst = forecast.horizonSummary[summaryKey];

  return (
    <GlassCard className="lg:col-span-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeader
          title="Weight Trend Projection"
          subtitle="Historical logs (solid) vs capped statistical projection (dashed) & uncertainty band"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={forecast.meta.confidence === "higher" ? "default" : "sand"}>
            {CONFIDENCE_LABELS[forecast.meta.confidence]}
          </Badge>
          {([7, 30, 90] as const).map((h) => (
            <Button
              key={h}
              size="sm"
              variant={horizon === h ? "default" : "outline"}
              onClick={() => setHorizon(h)}
            >
              {h}d
            </Button>
          ))}
        </div>
      </div>

      {!forecast.available ? (
        <div className="mt-4 rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] p-5 text-sm text-[#000000]">
          <p className="font-semibold">Not enough weigh-ins for a projection yet</p>
          <p className="mt-1 text-xs">{forecast.meta.confidenceReason}</p>
          <p className="mt-2 text-xs">
            Log at least 3 measurements on separate days in Weight &amp; Body to unlock a trend
            estimate with uncertainty bounds.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
              <p className="text-[11px] text-[#000000]">Latest logged</p>
              <p className="mt-0.5 text-lg font-semibold text-[#000000] tabular-nums">
                {forecast.latestWeightKg} kg
              </p>
            </div>
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
              <p className="text-[11px] text-[#000000]">{horizon}d estimate</p>
              <p className="mt-0.5 text-lg font-semibold text-[#000000] tabular-nums">
                {horizonEst ? `${horizonEst.lowKg}–${horizonEst.highKg} kg` : "N/A"}
              </p>
            </div>
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
              <p className="text-[11px] text-[#000000]">Trend slope</p>
              <p className="mt-0.5 text-lg font-semibold text-[#000000] tabular-nums">
                {forecast.slopeKgPerWeek !== null
                  ? `${forecast.slopeKgPerWeek > 0 ? "+" : ""}${forecast.slopeKgPerWeek} kg/wk`
                  : "N/A"}
              </p>
            </div>
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
              <p className="text-[11px] text-[#000000]">Observations</p>
              <p className="mt-0.5 text-lg font-semibold text-[#000000] tabular-nums">
                {forecast.meta.observationCount} logs
              </p>
            </div>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 4" stroke="#000000" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#000000" }} axisLine={false} tickLine={false} />
                <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "#000000" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: "14px",
                    border: "1px solid #FFFFFF",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="band"
                  name="Uncertainty range"
                  fill="#FFFFFF"
                  fillOpacity={0}
                  stroke="none"
                />
                <Line
                  type="monotone"
                  dataKey="actual"
                  name="Actual (kg)"
                  stroke="#000000"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#000000" }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="projected"
                  name="Projected trend (kg)"
                  stroke="#000000"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  connectNulls={false}
                />
                {forecast.targetWeightKg !== null && (
                  <ReferenceLine
                    y={forecast.targetWeightKg}
                    stroke="#000000"
                    strokeDasharray="3 3"
                    label={{
                      value: `Goal ${forecast.targetWeightKg} kg`,
                      position: "insideTopRight",
                      fontSize: 10,
                      fill: "#000000",
                    }}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <p className="text-[11px] text-[#000000]">
            {forecast.meta.confidenceReason} · {forecast.meta.method}. Projections are estimates,
            not guaranteed outcomes.
          </p>
        </div>
      )}
    </GlassCard>
  );
}
