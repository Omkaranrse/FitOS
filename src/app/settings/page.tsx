"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Check, Cloud, LogOut, RefreshCw, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { MockDataNotice } from "@/components/shared/mock-data-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWellness } from "@/features/wellness/wellness-provider";
import { MemorySettingsCard } from "@/features/personalization/components/memory-settings-card";
import { settingsSchema, type SettingsFormValues } from "@/features/wellness/schemas";

export default function SettingsPage() {
  const {
    state,
    userProfile,
    onboardingCompleted,
    syncStatus,
    sessionUser,
    mealLogs,
    customFoods,
    updateSettings,
    resetMockData,
    refreshCloudSync,
    logoutAndClearState,
  } = useWellness();
  const [savedNotice, setSavedNotice] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      name: state.profile.name,
      location: state.profile.location,
      weeklyFocus: state.profile.weeklyFocus,
      unitSystem: state.profile.unitSystem,
      calories: state.goals.calories,
      proteinGrams: state.goals.proteinGrams,
      carbsGrams: state.goals.carbsGrams,
      fatGrams: state.goals.fatGrams,
      waterMl: state.goals.waterMl,
      steps: state.goals.steps,
      activeMinutes: state.goals.activeMinutes,
      sleepHours: state.goals.sleepHours,
      targetWeightKg: state.goals.targetWeightKg,
      notificationsEnabled: state.profile.notificationsEnabled,
      hydrationReminders: state.profile.hydrationReminders,
      sleepReminders: state.profile.sleepReminders,
    },
  });

  const unitSystem = useWatch({ control, name: "unitSystem" });
  const notificationsEnabled = useWatch({ control, name: "notificationsEnabled" });
  const hydrationReminders = useWatch({ control, name: "hydrationReminders" });
  const sleepReminders = useWatch({ control, name: "sleepReminders" });

  const onSubmit = (values: SettingsFormValues) => {
    updateSettings(values);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <MockDataNotice className="mb-2" />
          <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
            Settings
          </h1>
          <p className="mt-1 text-sm text-[#000000]">
            Personalize your demo profile, daily targets, and measurement units.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={resetMockData}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Mock Data
        </Button>
      </div>

      {/* Data & Sync Status Panel */}
      <GlassCard className="mb-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-[#000000]">
              <Cloud className="h-4 w-4 text-[#000000]" />
              Data & Cloud Sync
            </p>
            <p className="mt-0.5 text-xs text-[#000000]">
              {sessionUser
                ? `Signed in as ${sessionUser.email ?? sessionUser.name} · Cloud mode (PostgreSQL)`
                : "Guest preview mode · Data stored locally in your browser"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {sessionUser ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void refreshCloudSync()}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh Sync
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void logoutAndClearState()}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </Button>
              </>
            ) : (
              <Button asChild variant="secondary" size="sm">
                <Link href="/login">Sign In for Cloud Sync</Link>
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
            <span className="text-[#000000]">Storage mode</span>
            <p className="mt-0.5 font-semibold capitalize text-[#000000]">{syncStatus.mode}</p>
          </div>
          <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
            <span className="text-[#000000]">Status</span>
            <p className="mt-0.5 font-semibold capitalize text-[#000000]">
              {syncStatus.state.replace("_", " ")}
            </p>
          </div>
          <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
            <span className="text-[#000000]">Last synced</span>
            <p className="mt-0.5 font-semibold text-[#000000] tabular-nums">
              {syncStatus.lastSyncedAt
                ? new Date(syncStatus.lastSyncedAt).toLocaleTimeString()
                : "Not synced"}
            </p>
          </div>
          <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
            <span className="text-[#000000]">Records loaded</span>
            <p className="mt-0.5 font-semibold text-[#000000] tabular-nums">
              {mealLogs.length} meals · {customFoods.length} custom
            </p>
          </div>
        </div>

        {syncStatus.errorMessage && (
          <p className="rounded-xl border border-[#FFFFFF] bg-[#FFFFFF] px-3 py-2 text-xs text-[#000000]">
            {syncStatus.errorMessage}
          </p>
        )}
      </GlassCard>

      <GlassCard className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#000000]">
            {onboardingCompleted && userProfile
              ? "Personalized Health Profile Active"
              : "Complete Health Onboarding"}
          </p>
          <p className="mt-0.5 text-xs text-[#000000] tabular-nums">
            {onboardingCompleted && userProfile
              ? `BMI ${userProfile.calculatedTargets.bmi} · Est. BMR ${userProfile.calculatedTargets.estimatedBmr} kcal · Est. TDEE ${userProfile.calculatedTargets.estimatedTdee} kcal · ${userProfile.dietary.foodPreference.replace("_", " ")}`
              : "Run the guided onboarding flow to calculate BMR, TDEE, calories, macros, hydration, and steps."}
          </p>
        </div>
        <Button asChild variant="secondary" size="sm" className="shrink-0 self-start sm:self-center">
          <Link href="/onboarding">
            {onboardingCompleted ? "Edit Onboarding Profile" : "Start Onboarding"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </GlassCard>

      {/* Personal AI Memory & Preferences */}
      <MemorySettingsCard />

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <GlassCard className="lg:col-span-6 space-y-4">
          <SectionHeader title="Profile" subtitle="Displayed locally across FITOS" />
          <div className="space-y-1.5">
            <Label htmlFor="set-name">Display name</Label>
            <Input id="set-name" {...register("name")} />
            {errors.name && <p className="text-[11px] text-[#000000]">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-loc">Location</Label>
            <Input id="set-loc" {...register("location")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-focus">Weekly focus</Label>
            <Input id="set-focus" {...register("weeklyFocus")} />
          </div>
          <div className="space-y-1.5">
            <Label>Measurement units</Label>
            <Select
              value={unitSystem}
              onValueChange={(v) => setValue("unitSystem", v as "metric" | "imperial")}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="metric">Metric (kg, cm, ml)</SelectItem>
                <SelectItem value="imperial">Imperial (lb, in, ml)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-6 space-y-4">
          <SectionHeader title="Daily Targets" subtitle="Rings and charts recalculate instantly" />
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="set-cal">Calories (kcal)</Label>
              <Input id="set-cal" type="number" {...register("calories", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-water">Water (ml)</Label>
              <Input id="set-water" type="number" {...register("waterMl", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-pro">Protein (g)</Label>
              <Input id="set-pro" type="number" {...register("proteinGrams", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-carb">Carbs (g)</Label>
              <Input id="set-carb" type="number" {...register("carbsGrams", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-fat">Fats (g)</Label>
              <Input id="set-fat" type="number" {...register("fatGrams", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-steps">Daily steps</Label>
              <Input id="set-steps" type="number" {...register("steps", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-sleep">Sleep (hours)</Label>
              <Input id="set-sleep" type="number" step="0.5" {...register("sleepHours", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-wt">Target weight (kg)</Label>
              <Input id="set-wt" type="number" step="0.5" {...register("targetWeightKg", { valueAsNumber: true })} />
            </div>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-12 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-3 text-xs font-medium text-[#000000] cursor-pointer">
              <Switch
                checked={notificationsEnabled}
                onCheckedChange={(v) => setValue("notificationsEnabled", v)}
              />
              In-app insights
            </label>
            <label className="flex items-center gap-3 text-xs font-medium text-[#000000] cursor-pointer">
              <Switch
                checked={hydrationReminders}
                onCheckedChange={(v) => setValue("hydrationReminders", v)}
              />
              Hydration nudges
            </label>
            <label className="flex items-center gap-3 text-xs font-medium text-[#000000] cursor-pointer">
              <Switch
                checked={sleepReminders}
                onCheckedChange={(v) => setValue("sleepReminders", v)}
              />
              Evening wind-down
            </label>
          </div>

          <Button type="submit" size="lg">
            {savedNotice ? (
              <>
                <Check className="h-4 w-4" />
                Saved locally
              </>
            ) : (
              "Save Preferences"
            )}
          </Button>
        </GlassCard>
      </form>
    </AppShell>
  );
}
