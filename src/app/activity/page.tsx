"use client";

import React, { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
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
import { Activity, Flame, Footprints, HeartPulse, Plus } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { ProgressRing } from "@/components/shared/progress-ring";
import { SectionHeader } from "@/components/shared/section-header";
import { MockDataNotice } from "@/components/shared/mock-data-notice";
import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWellness } from "@/features/wellness/wellness-provider";
import { logWorkoutSchema, type LogWorkoutFormValues } from "@/features/wellness/schemas";
import { WEEKLY_ACTIVITY_DATA } from "@/data/mock-data";
import { formatNumber } from "@/lib/utils";
import { calculateWorkoutTotals } from "@/lib/wellness-math";

export default function ActivityPage() {
  const { state, stepsPct, logWorkout } = useWellness();
  const [open, setOpen] = useState(false);
  const workoutTotals = calculateWorkoutTotals(state.workouts);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<LogWorkoutFormValues>({
    resolver: zodResolver(logWorkoutSchema),
    defaultValues: {
      title: "",
      type: "strength",
      durationMin: 40,
      caloriesBurned: 260,
      intensity: "moderate",
    },
  });

  const workoutType = useWatch({ control, name: "type" });
  const workoutIntensity = useWatch({ control, name: "intensity" });

  const onSubmit = (values: LogWorkoutFormValues) => {
    logWorkout(values);
    reset();
    setOpen(false);
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <MockDataNotice className="mb-2" />
          <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
            Activity
          </h1>
          <p className="mt-1 text-sm text-[#000000]">
            Movement consistency, active energy, and recent training sessions.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" />
              Log Workout
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Log a session</DialogTitle>
              <DialogDescription>
                Record a workout to update your local activity history and active calories.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="wo-title">Session title</Label>
                <Input id="wo-title" placeholder="e.g. Evening Pilates Flow" {...register("title")} />
                {errors.title && (
                  <p className="text-[11px] text-[#000000]">{errors.title.message}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select
                    value={workoutType}
                    onValueChange={(v) => setValue("type", v as LogWorkoutFormValues["type"])}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="strength">Strength</SelectItem>
                      <SelectItem value="cardio">Cardio</SelectItem>
                      <SelectItem value="walking">Walking</SelectItem>
                      <SelectItem value="mobility">Mobility</SelectItem>
                      <SelectItem value="recovery">Recovery</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Intensity</Label>
                  <Select
                    value={workoutIntensity}
                    onValueChange={(v) => setValue("intensity", v as LogWorkoutFormValues["intensity"])}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="moderate">Moderate</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="wo-dur">Duration (min)</Label>
                  <Input id="wo-dur" type="number" {...register("durationMin", { valueAsNumber: true })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wo-cal">Calories burned</Label>
                  <Input id="wo-cal" type="number" {...register("caloriesBurned", { valueAsNumber: true })} />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit">Save Workout</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <GlassCard className="lg:col-span-4 flex flex-col items-center justify-center text-center">
          <ProgressRing value={stepsPct} size={170} strokeWidth={13} color="#000000">
            <Footprints className="h-5 w-5 text-[#000000]" />
            <span className="mt-1 text-2xl font-semibold text-[#000000] tabular-nums">
              {formatNumber(state.stepsToday)}
            </span>
            <span className="text-[11px] text-[#000000]">
              / {formatNumber(state.goals.steps)} steps
            </span>
          </ProgressRing>
          <div className="mt-5 grid w-full grid-cols-2 gap-2.5 text-left">
            <div className="rounded-2xl bg-[#FFFFFF] p-3 border border-[#000000]">
              <div className="flex items-center gap-1 text-[11px] text-[#000000]">
                <Flame className="h-3.5 w-3.5 text-[#FFFFFF]" />
                Active kcal
              </div>
              <p className="mt-1 text-lg font-semibold text-[#000000] tabular-nums">
                {state.activeCaloriesBurned}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FFFFFF] p-3 border border-[#000000]">
              <div className="flex items-center gap-1 text-[11px] text-[#000000]">
                <HeartPulse className="h-3.5 w-3.5 text-[#000000]" />
                RHR / HRV
              </div>
              <p className="mt-1 text-lg font-semibold text-[#000000] tabular-nums">
                {state.restingHeartRate} · {state.hrvMs}
              </p>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-8">
          <SectionHeader
            title="Weekly Steps"
            subtitle={`${workoutTotals.count} sessions · ${workoutTotals.minutes} total minutes logged`}
          />
          <div className="mt-4 h-[235px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={WEEKLY_ACTIVITY_DATA} margin={{ top: 8, right: 6, left: -12, bottom: 0 }}>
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
                <Bar dataKey="steps" name="Steps" fill="#000000" radius={[12, 12, 4, 4]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-12">
          <SectionHeader title="Recent Sessions" subtitle="Training and recovery log" />
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {state.workouts.map((wo) => (
              <div
                key={wo.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#000000] bg-[#FFFFFF] p-4"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFFFFF] text-[#000000]">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#000000]">{wo.title}</p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-[#000000]">
                      <Badge variant="muted" className="capitalize py-0 text-[10px]">
                        {wo.type}
                      </Badge>
                      <span>{wo.dateLabel} · {wo.time}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-sm font-semibold text-[#000000]">{wo.durationMin} min</p>
                  <p className="text-[11px] text-[#000000]">{wo.caloriesBurned} kcal</p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </AppShell>
  );
}
