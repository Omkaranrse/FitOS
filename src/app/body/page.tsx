"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { MockDataNotice } from "@/components/shared/mock-data-notice";
import { WeightChartCard } from "@/features/overview/weight-chart-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useWellness } from "@/features/wellness/wellness-provider";
import { logWeightSchema, type LogWeightFormValues } from "@/features/wellness/schemas";
import { formatWeight } from "@/lib/utils";

export default function BodyPage() {
  const { state, latestWeightKg, logWeight } = useWellness();
  const [open, setOpen] = useState(false);
  const unit = state.profile.unitSystem;
  const latest = state.weightHistory[state.weightHistory.length - 1];
  const remainingKg = Number((latestWeightKg - state.goals.targetWeightKg).toFixed(1));

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LogWeightFormValues>({
    resolver: zodResolver(logWeightSchema),
    defaultValues: {
      weightKg: latestWeightKg,
      bodyFatPct: latest?.bodyFatPct ?? 17.8,
      date: new Date().toISOString().slice(0, 10),
    },
  });

  const onSubmit = (values: LogWeightFormValues) => {
    logWeight(values);
    setOpen(false);
  };

  const recent = [...state.weightHistory].reverse().slice(0, 8);

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <MockDataNotice className="mb-2" />
          <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
            Weight & Body
          </h1>
          <p className="mt-1 text-sm text-[#000000]">
            Calm long-term trends over daily noise.{" "}
            <Link href="/predictions" className="font-medium text-[#000000] underline">
              View Weight Projection →
            </Link>
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" />
              Log Weight
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Log weigh-in</DialogTitle>
              <DialogDescription>
                Enter your measurement in kg (automatically displayed in {unit}).
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="wt-kg">Weight (kg)</Label>
                <Input id="wt-kg" type="number" step="0.1" {...register("weightKg", { valueAsNumber: true })} />
                {errors.weightKg && (
                  <p className="text-[11px] text-[#000000]">{errors.weightKg.message}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="wt-bf">Body fat % (optional)</Label>
                  <Input
                    id="wt-bf"
                    type="number"
                    step="0.1"
                    {...register("bodyFatPct", {
                      setValueAs: (v) => (v === "" || v === null ? undefined : Number(v)),
                    })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wt-date">Date</Label>
                  <Input id="wt-date" type="date" {...register("date")} />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Entry</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Metrics row */}
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Current", value: formatWeight(latestWeightKg, unit) },
          { label: "Target", value: formatWeight(state.goals.targetWeightKg, unit) },
          {
            label: "To Goal",
            value: `${remainingKg > 0 ? "" : "+"}${formatWeight(Math.abs(remainingKg), unit)}`,
          },
          { label: "Body Fat Est.", value: `${latest?.bodyFatPct ?? 17.8}%` },
        ].map((stat) => (
          <GlassCard key={stat.label} className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#000000]">{stat.label}</p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#000000] tabular-nums">
              {stat.value}
            </p>
          </GlassCard>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <WeightChartCard />

        <GlassCard className="lg:col-span-4">
          <SectionHeader title="Recent Check-ins" subtitle="Latest logged entries" />
          <div className="mt-4 divide-y divide-[#000000]/[0.06]">
            {recent.map((row) => (
              <div key={row.id} className="flex items-center justify-between py-2.5 text-xs">
                <span className="text-[#000000]">{row.label}</span>
                <div className="text-right tabular-nums">
                  <span className="font-semibold text-[#000000]">
                    {formatWeight(row.weightKg, unit)}
                  </span>
                  {row.bodyFatPct ? (
                    <span className="ml-2 text-[11px] text-[#000000]">{row.bodyFatPct}%</span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </AppShell>
  );
}
