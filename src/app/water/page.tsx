"use client";

import React, { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Droplets, Plus, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { ProgressRing } from "@/components/shared/progress-ring";
import { SectionHeader } from "@/components/shared/section-header";
import { MockDataNotice } from "@/components/shared/mock-data-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWellness } from "@/features/wellness/wellness-provider";
import { customWaterSchema, type CustomWaterFormValues } from "@/features/wellness/schemas";
import { WEEKLY_HYDRATION_DATA } from "@/data/mock-data";
import { formatMlToLiters } from "@/lib/utils";

export default function WaterPage() {
  const { state, waterTotalMl, waterPct, addWater, undoLastWater } = useWellness();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomWaterFormValues>({
    resolver: zodResolver(customWaterSchema),
    defaultValues: { amountMl: 350, label: "Herbal Tea" },
  });

  const onSubmit = (values: CustomWaterFormValues) => {
    addWater(values.amountMl, values.label);
    reset({ amountMl: 350, label: "Herbal Tea" });
  };

  const chartData = useMemo(
    () =>
      WEEKLY_HYDRATION_DATA.map((d) =>
        d.day === "Wed" ? { ...d, ml: waterTotalMl } : d
      ),
    [waterTotalMl]
  );

  return (
    <AppShell>
      <div className="mb-6">
        <MockDataNotice className="mb-2" />
        <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
          Water & Hydration
        </h1>
        <p className="mt-1 text-sm text-[#000000]">
          Log intake throughout the day to support steady focus and recovery.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <GlassCard className="lg:col-span-5 flex flex-col items-center text-center">
          <ProgressRing
            value={waterPct}
            size={188}
            strokeWidth={14}
            color="#000000"
            trackColor="#FFFFFF"
          >
            <Droplets className="h-5 w-5 text-[#000000]" />
            <span className="mt-1 text-3xl font-semibold text-[#000000] tabular-nums">
              {formatMlToLiters(waterTotalMl)}
            </span>
            <span className="mt-0.5 text-xs text-[#000000] tabular-nums">
              of {formatMlToLiters(state.goals.waterMl)} ({waterPct}%)
            </span>
          </ProgressRing>

          <div className="mt-6 grid w-full grid-cols-3 gap-2">
            {[250, 500, 750].map((ml) => (
              <Button
                key={ml}
                variant={ml === 500 ? "default" : "secondary"}
                size="sm"
                onClick={() => addWater(ml, `${ml} ml Quick Add`)}
              >
                <Plus className="h-3.5 w-3.5" />
                {ml} ml
              </Button>
            ))}
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={undoLastWater}
            disabled={state.waterLogs.length === 0}
            className="mt-3"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Undo last entry
          </Button>
        </GlassCard>

        <GlassCard className="lg:col-span-7 flex flex-col justify-between">
          <SectionHeader title="7-Day Hydration Trend" subtitle="Milliliters logged per day" />
          <div className="mt-4 h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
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
                  formatter={(v: unknown) => [`${v} ml`, "Hydration"]}
                />
                <Bar dataKey="ml" fill="#000000" radius={[12, 12, 4, 4]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Custom entry form */}
        <GlassCard className="lg:col-span-5">
          <SectionHeader title="Custom Entry" subtitle="Add tea, electrolytes, or custom bottle" />
          <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="water-amount">Amount (ml)</Label>
              <Input id="water-amount" type="number" {...register("amountMl", { valueAsNumber: true })} />
              {errors.amountMl && (
                <p className="text-[11px] text-[#000000]">{errors.amountMl.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="water-label">Label</Label>
              <Input id="water-label" placeholder="e.g. Matcha or Electrolytes" {...register("label")} />
              {errors.label && (
                <p className="text-[11px] text-[#000000]">{errors.label.message}</p>
              )}
            </div>
            <Button type="submit" className="w-full">
              Add Entry
            </Button>
          </form>
        </GlassCard>

        {/* Today's log */}
        <GlassCard className="lg:col-span-7">
          <SectionHeader
            title="Today's Intake Log"
            subtitle={`${state.waterLogs.length} entries recorded`}
          />
          <div className="mt-4 space-y-2">
            {[...state.waterLogs].reverse().map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-2xl border border-[#000000] bg-[#FFFFFF] px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFFFFF] text-[#000000]">
                    <Droplets className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#000000]">{log.label}</p>
                    <p className="text-[11px] text-[#000000] tabular-nums">{log.time}</p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-[#000000] tabular-nums">
                  +{log.amountMl} ml
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </AppShell>
  );
}
