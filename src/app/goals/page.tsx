"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Loader2,
  Pause,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWellness } from "@/features/wellness/wellness-provider";
import { DEMO_GOALS } from "@/lib/demo-fallback";
import type {
  GoalCategory,
  GoalFrequency,
  GoalPriority,
  GoalRecord,
  GoalStatus,
} from "@/lib/coaching/types";

const GUEST_GOALS_KEY = "fitos-guest-goals-v1";

const CATEGORIES: GoalCategory[] = [
  "weight",
  "nutrition",
  "protein",
  "hydration",
  "activity",
  "workout",
  "sleep",
  "wellness",
];

interface ProfileTargets {
  calories: number;
  proteinGrams: number;
  waterMl: number;
  dailySteps: number;
  sleepHours: number;
  targetWeightKg: number;
}

export default function GoalsPage() {
  const { sessionUser, todayDateKey } = useWellness();
  const [goals, setGoals] = useState<GoalRecord[]>([]);
  const [profileTargets, setProfileTargets] = useState<ProfileTargets | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<"all" | GoalStatus>("active");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<GoalCategory>("protein");
  const [targetValue, setTargetValue] = useState("");
  const [unit, setUnit] = useState("");
  const [frequency, setFrequency] = useState<GoalFrequency>("daily");
  const [priority, setPriority] = useState<GoalPriority>("medium");

  const loadCloud = useCallback(async () => {
    if (!sessionUser) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/goals");
      const data = (await res.json().catch(() => ({}))) as {
        goals?: GoalRecord[];
        profileTargets?: ProfileTargets | null;
        error?: string;
      };
      if (!res.ok) {
        setGoals(DEMO_GOALS);
        setError("Backend unavailable — showing demo preview goals.");
        return;
      }
      setGoals(data.goals ?? []);
      setProfileTargets(data.profileTargets ?? null);
    } catch {
      setGoals(DEMO_GOALS);
      setError("Network error — showing demo preview goals.");
    } finally {
      setLoading(false);
    }
  }, [sessionUser]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (sessionUser) {
        void loadCloud();
        return;
      }
      try {
        setGoals(JSON.parse(localStorage.getItem(GUEST_GOALS_KEY) ?? "[]") as GoalRecord[]);
      } catch {
        setGoals([]);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [sessionUser, loadCloud]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError(null);

    const parsedTarget = targetValue.trim() ? Number(targetValue) : null;
    if (parsedTarget !== null && (!Number.isFinite(parsedTarget) || parsedTarget <= 0)) {
      setError("Target value must be a positive number.");
      setSaving(false);
      return;
    }

    try {
      if (sessionUser) {
        const res = await fetch("/api/goals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            description,
            category,
            targetValue: parsedTarget,
            unit: unit.trim() || null,
            frequency,
            priority,
            startDateKey: todayDateKey,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) {
          setError(data.error ?? "Failed to create goal.");
          return;
        }
        await loadCloud();
      } else {
        const now = new Date().toISOString();
        const created: GoalRecord = {
          id: crypto.randomUUID(),
          title: title.trim(),
          description: description.trim(),
          category,
          targetValue: parsedTarget,
          unit: unit.trim() || null,
          frequency,
          startDateKey: todayDateKey,
          targetDateKey: null,
          currentValue: null,
          status: "active",
          priority,
          linkedMetric: null,
          createdAt: now,
          updatedAt: now,
        };
        const next = [created, ...goals];
        setGoals(next);
        localStorage.setItem(GUEST_GOALS_KEY, JSON.stringify(next));
      }
      setTitle("");
      setDescription("");
      setTargetValue("");
      setUnit("");
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (goalId: string, status: GoalStatus) => {
    setError(null);
    if (sessionUser) {
      const res = await fetch(`/api/goals/${goalId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        setError("Failed to update goal.");
        return;
      }
      await loadCloud();
    } else {
      const next = goals.map((g) => (g.id === goalId ? { ...g, status } : g));
      setGoals(next);
      localStorage.setItem(GUEST_GOALS_KEY, JSON.stringify(next));
    }
  };

  const handleDelete = async (goalId: string) => {
    setError(null);
    if (sessionUser) {
      const res = await fetch(`/api/goals/${goalId}`, { method: "DELETE" });
      if (!res.ok) {
        setError("Failed to delete goal.");
        return;
      }
      await loadCloud();
    } else {
      const next = goals.filter((g) => g.id !== goalId);
      setGoals(next);
      localStorage.setItem(GUEST_GOALS_KEY, JSON.stringify(next));
    }
  };

  const visibleGoals =
    filter === "all" ? goals : goals.filter((g) => g.status === filter);

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
            Personal Goals
          </h1>
          <p className="mt-1 text-sm text-[#000000]">
            {sessionUser
              ? "Synced to PostgreSQL · profile targets remain the source of truth."
              : "Guest mode (saved locally) · sign in to persist goals in the cloud."}
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          New Goal
        </Button>
      </div>

      {profileTargets && (
        <GlassCard className="mb-5">
          <SectionHeader
            title="Profile Targets (Source of Truth)"
            subtitle="Calculated from your onboarding profile — AI never alters these automatically"
          />
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Calories", val: `${profileTargets.calories} kcal` },
              { label: "Protein", val: `${profileTargets.proteinGrams} g` },
              { label: "Water", val: `${profileTargets.waterMl} ml` },
              { label: "Steps", val: `${profileTargets.dailySteps}` },
              { label: "Sleep", val: `${profileTargets.sleepHours} h` },
              { label: "Target Wt", val: `${profileTargets.targetWeightKg} kg` },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-[#000000] bg-[#FFFFFF] p-2.5">
                <p className="text-[10px] text-[#000000]">{item.label}</p>
                <p className="text-xs font-semibold text-[#000000] tabular-nums">{item.val}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-2.5 text-xs text-[#000000]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showForm && (
        <GlassCard className="mb-5">
          <SectionHeader title="Create Goal" subtitle="All adjustments remain user-confirmed" />
          <form onSubmit={(e) => void handleCreate(e)} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Hit 4 strength workouts weekly"
              className="rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-sm text-[#000000] sm:col-span-2"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GoalCategory)}
              className="rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-sm text-[#000000]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as GoalPriority)}
              className="rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-sm text-[#000000]"
            >
              <option value="high">High priority</option>
              <option value="medium">Medium priority</option>
              <option value="low">Low priority</option>
            </select>
            <input
              type="number"
              step="any"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              placeholder="Target (optional)"
              className="rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-sm text-[#000000]"
            />
            <input
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="Unit (e.g., g, ml, days)"
              className="rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-sm text-[#000000]"
            />
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as GoalFrequency)}
              className="rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-sm text-[#000000]"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="overall">Overall</option>
            </select>
            <div className="flex items-center gap-2">
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Goal"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why this goal matters (optional)"
              className="rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-sm text-[#000000] sm:col-span-2 lg:col-span-4"
            />
          </form>
        </GlassCard>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {(["active", "paused", "completed", "archived", "all"] as const).map((tab) => (
          <Button
            key={tab}
            size="sm"
            variant={filter === tab ? "default" : "outline"}
            className="capitalize"
            onClick={() => setFilter(tab)}
          >
            {tab}
          </Button>
        ))}
      </div>

      {loading && goals.length === 0 ? (
        <GlassCard className="flex items-center justify-center py-12 text-xs text-[#000000]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading goals...
        </GlassCard>
      ) : visibleGoals.length === 0 ? (
        <GlassCard className="py-10 text-center">
          <p className="text-sm font-semibold text-[#000000]">No {filter === "all" ? "" : filter} goals</p>
          <p className="mt-1 text-xs text-[#000000]">
            Create a focused goal to track alongside your personalized FitOS targets.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleGoals.map((goal) => (
            <GlassCard key={goal.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-semibold text-[#000000]">{goal.title}</p>
                    <Badge variant="subtle" className="capitalize">
                      {goal.category}
                    </Badge>
                    <Badge
                      variant={
                        goal.priority === "high"
                          ? "sand"
                          : goal.priority === "medium"
                          ? "default"
                          : "subtle"
                      }
                      className="capitalize"
                    >
                      {goal.priority}
                    </Badge>
                  </div>
                  {goal.description && (
                    <p className="mt-1 text-xs text-[#000000]">{goal.description}</p>
                  )}
                  <p className="mt-2 text-xs text-[#000000]">
                    {goal.targetValue !== null
                      ? `Target: ${goal.targetValue} ${goal.unit ?? ""} (${goal.frequency})`
                      : `Frequency: ${goal.frequency}`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => void handleDelete(goal.id)}
                  aria-label="Delete goal"
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#000000]" />
                </Button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {goal.status !== "completed" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleStatusChange(goal.id, "completed")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Complete
                  </Button>
                )}
                {goal.status === "active" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleStatusChange(goal.id, "paused")}
                  >
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </Button>
                )}
                {goal.status === "paused" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleStatusChange(goal.id, "active")}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Resume
                  </Button>
                )}
                {goal.status !== "archived" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleStatusChange(goal.id, "archived")}
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Archive
                  </Button>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </AppShell>
  );
}
