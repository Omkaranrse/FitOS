"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  Loader2,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWellness } from "@/features/wellness/wellness-provider";
import { DEMO_HABITS, DEMO_HABIT_METRICS } from "@/lib/demo-fallback";
import { calculateHabitMetrics } from "@/lib/coaching/habit-calculator";
import type {
  CheckInStatus,
  GoalCategory,
  HabitCheckInRecord,
  HabitFrequency,
  HabitMetrics,
  HabitRecommendation,
  HabitRecord,
} from "@/lib/coaching/types";
import { cn } from "@/lib/utils";

const GUEST_HABITS_KEY = "fitos-guest-habits-v1";
const GUEST_CHECKINS_KEY = "fitos-guest-checkins-v1";

const CATEGORIES: GoalCategory[] = [
  "hydration",
  "protein",
  "nutrition",
  "workout",
  "activity",
  "sleep",
  "weight",
  "wellness",
];

function statusLabel(status: CheckInStatus): string {
  switch (status) {
    case "completed":
      return "Completed";
    case "not_completed":
      return "Missed";
    case "skipped":
      return "Skipped";
    case "rest_day":
      return "Rest day";
    default:
      return "Not recorded";
  }
}

export default function HabitsPage() {
  const { sessionUser, todayDateKey } = useWellness();
  const [habits, setHabits] = useState<HabitRecord[]>([]);
  const [checkIns, setCheckIns] = useState<HabitCheckInRecord[]>([]);
  const [serverMetrics, setServerMetrics] = useState<HabitMetrics[]>([]);
  const [recommendations, setRecommendations] = useState<HabitRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<GoalCategory>("hydration");
  const [frequency, setFrequency] = useState<HabitFrequency>("daily");
  const [weeklyTarget, setWeeklyTarget] = useState(3);

  const loadCloud = useCallback(async () => {
    if (!sessionUser) return;
    setLoading(true);
    setError(null);
    try {
      const [hRes, cRes] = await Promise.all([
        fetch(`/api/habits?dateKey=${encodeURIComponent(todayDateKey)}`),
        fetch(`/api/coaching/daily?dateKey=${encodeURIComponent(todayDateKey)}`),
      ]);
      const hData = (await hRes.json().catch(() => ({}))) as {
        habits?: HabitRecord[];
        checkIns?: HabitCheckInRecord[];
        metrics?: HabitMetrics[];
        error?: string;
      };
      if (!hRes.ok) {
        setHabits(DEMO_HABITS);
        setServerMetrics(DEMO_HABIT_METRICS);
        setError("Backend unavailable — showing demo preview habits.");
        return;
      }
      setHabits(hData.habits ?? []);
      setCheckIns(hData.checkIns ?? []);
      setServerMetrics(hData.metrics ?? []);

      if (cRes.ok) {
        const cData = (await cRes.json().catch(() => ({}))) as {
          recommendations?: HabitRecommendation[];
        };
        setRecommendations(cData.recommendations ?? []);
      }
    } catch {
      setHabits(DEMO_HABITS);
      setServerMetrics(DEMO_HABIT_METRICS);
      setError("Network error — showing demo preview habits.");
    } finally {
      setLoading(false);
    }
  }, [sessionUser, todayDateKey]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (sessionUser) {
        void loadCloud();
        return;
      }
      try {
        const savedHabits = JSON.parse(localStorage.getItem(GUEST_HABITS_KEY) ?? "[]") as HabitRecord[];
        const savedCheckIns = JSON.parse(
          localStorage.getItem(GUEST_CHECKINS_KEY) ?? "[]"
        ) as HabitCheckInRecord[];
        setHabits(savedHabits);
        setCheckIns(savedCheckIns);
        setServerMetrics([]);
        setRecommendations([]);
      } catch {
        setHabits([]);
        setCheckIns([]);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [sessionUser, loadCloud]);

  const metricsByHabit = useMemo(() => {
    const map = new Map<string, HabitMetrics>();
    if (sessionUser && serverMetrics.length > 0) {
      for (const m of serverMetrics) map.set(m.habitId, m);
      return map;
    }
    for (const h of habits) {
      map.set(h.id, calculateHabitMetrics({ habit: h, checkIns, dateKey: todayDateKey }));
    }
    return map;
  }, [sessionUser, serverMetrics, habits, checkIns, todayDateKey]);

  const persistGuest = (nextHabits: HabitRecord[], nextCheckIns: HabitCheckInRecord[]) => {
    localStorage.setItem(GUEST_HABITS_KEY, JSON.stringify(nextHabits));
    localStorage.setItem(GUEST_CHECKINS_KEY, JSON.stringify(nextCheckIns));
  };

  const handleCreateHabit = async (payload: {
    title: string;
    description: string;
    category: GoalCategory;
    frequency: HabitFrequency;
    schedule: { daysOfWeek?: number[]; weeklyTargetCount?: number } | null;
    targetValue?: number | null;
    unit?: string | null;
  }) => {
    if (!payload.title.trim()) return;
    setError(null);
    setSavingId("create");
    try {
      if (sessionUser) {
        const res = await fetch("/api/habits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, startDateKey: todayDateKey }),
        });
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) {
          setError(data.error ?? "Failed to save habit.");
          return;
        }
        await loadCloud();
      } else {
        const now = new Date().toISOString();
        const created: HabitRecord = {
          id: crypto.randomUUID(),
          title: payload.title.trim(),
          description: payload.description.trim(),
          category: payload.category,
          frequency: payload.frequency,
          schedule: payload.schedule,
          targetValue: payload.targetValue ?? null,
          unit: payload.unit ?? null,
          preferredTime: null,
          startDateKey: todayDateKey,
          status: "active",
          createdAt: now,
          updatedAt: now,
        };
        const next = [created, ...habits];
        setHabits(next);
        persistGuest(next, checkIns);
      }
      setTitle("");
      setDescription("");
      setShowForm(false);
    } catch {
      setError("Network error while creating habit.");
    } finally {
      setSavingId(null);
    }
  };

  const handleCheckIn = async (
    habitId: string,
    status: Exclude<CheckInStatus, "not_recorded">
  ) => {
    setError(null);
    setSavingId(habitId);
    try {
      if (sessionUser) {
        const res = await fetch(`/api/habits/${habitId}/checkins`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dateKey: todayDateKey, status }),
        });
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) {
          setError(data.error ?? "Failed to save check-in.");
          return;
        }
        await loadCloud();
      } else {
        const filtered = checkIns.filter(
          (c) => !(c.habitId === habitId && c.dateKey === todayDateKey)
        );
        const created: HabitCheckInRecord = {
          id: crypto.randomUUID(),
          habitId,
          dateKey: todayDateKey,
          status,
          actualValue: null,
          note: null,
          completedAt: status === "completed" ? new Date().toISOString() : null,
        };
        const next = [created, ...filtered];
        setCheckIns(next);
        persistGuest(habits, next);
      }
    } catch {
      setError("Network error while saving check-in.");
    } finally {
      setSavingId(null);
    }
  };

  const handleTogglePause = async (habit: HabitRecord) => {
    const nextStatus = habit.status === "paused" ? "active" : "paused";
    setSavingId(habit.id);
    setError(null);
    try {
      if (sessionUser) {
        const res = await fetch(`/api/habits/${habit.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        });
        if (!res.ok) {
          setError("Failed to update habit status.");
          return;
        }
        await loadCloud();
      } else {
        const next = habits.map((h) =>
          h.id === habit.id ? { ...h, status: nextStatus as HabitRecord["status"] } : h
        );
        setHabits(next);
        persistGuest(next, checkIns);
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (habitId: string) => {
    setSavingId(habitId);
    setError(null);
    try {
      if (sessionUser) {
        const res = await fetch(`/api/habits/${habitId}`, { method: "DELETE" });
        if (!res.ok) {
          setError("Failed to delete habit.");
          return;
        }
        await loadCloud();
      } else {
        const nextH = habits.filter((h) => h.id !== habitId);
        const nextC = checkIns.filter((c) => c.habitId !== habitId);
        setHabits(nextH);
        setCheckIns(nextC);
        persistGuest(nextH, nextC);
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
            Habits & Daily Check-Ins
          </h1>
          <p className="mt-1 text-sm text-[#000000]">
            {sessionUser
              ? "Synced to PostgreSQL · unrecorded days are never treated as failures."
              : "Guest mode (saved locally) · sign in to sync habits across devices."}
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          New Habit
        </Button>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-2.5 text-xs text-[#000000]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showForm && (
        <GlassCard className="mb-5">
          <SectionHeader title="Create a Habit" subtitle="Keep it small, repeatable, and clear" />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleCreateHabit({
                title,
                description,
                category,
                frequency,
                schedule:
                  frequency === "weekly_target"
                    ? { weeklyTargetCount: weeklyTarget }
                    : frequency === "weekdays"
                    ? { daysOfWeek: [1, 2, 3, 4, 5] }
                    : null,
              });
            }}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Drink water after waking up"
              className="rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-sm text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#000000] sm:col-span-2"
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
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
              className="rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-sm text-[#000000]"
            >
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays (Mon–Fri)</option>
              <option value="weekly_target">Weekly target</option>
            </select>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional cue or note"
              className="rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-sm text-[#000000] sm:col-span-2"
            />
            {frequency === "weekly_target" && (
              <input
                type="number"
                min={1}
                max={7}
                value={weeklyTarget}
                onChange={(e) => setWeeklyTarget(Number(e.target.value))}
                className="rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-sm text-[#000000]"
              />
            )}
            <div className="flex items-center gap-2">
              <Button type="submit" disabled={savingId === "create"}>
                {savingId === "create" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Habit"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </GlassCard>
      )}

      {/* Recommendations from Milestone 8.2 Intelligence */}
      {sessionUser && recommendations.length > 0 && (
        <GlassCard className="mb-5 bg-[#FFFFFF] from-white ">
          <SectionHeader
            title="Suggested Habits for You"
            subtitle="Grounded in your FitOS logs · accept explicitly to activate"
            action={<Sparkles className="h-4 w-4 text-[#000000]" />}
          />
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {recommendations.map((rec) => (
              <div
                key={rec.candidateKey}
                className="flex flex-col justify-between rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3.5"
              >
                <div>
                  <Badge variant="default" className="capitalize">
                    {rec.category}
                  </Badge>
                  <p className="mt-2 text-sm font-semibold text-[#000000]">{rec.title}</p>
                  <p className="mt-1 text-xs text-[#000000]">{rec.explanation}</p>
                </div>
                <Button
                  size="sm"
                  className="mt-3 w-full"
                  disabled={savingId === "create"}
                  onClick={() =>
                    void handleCreateHabit({
                      title: rec.title,
                      description: rec.description,
                      category: rec.category,
                      frequency: rec.frequency,
                      schedule: rec.schedule,
                      targetValue: rec.targetValue,
                      unit: rec.unit,
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Habit
                </Button>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Habit List */}
      {loading && habits.length === 0 ? (
        <GlassCard className="flex items-center justify-center py-12 text-xs text-[#000000]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading habits...
        </GlassCard>
      ) : habits.length === 0 ? (
        <GlassCard className="py-10 text-center">
          <p className="text-sm font-semibold text-[#000000]">No habits yet</p>
          <p className="mt-1 text-xs text-[#000000]">
            Create one small daily habit or accept a personalized suggestion above.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {habits.map((habit) => {
            const metric = metricsByHabit.get(habit.id);
            const busy = savingId === habit.id;
            return (
              <GlassCard key={habit.id} className={cn(habit.status === "paused" && "opacity-100")}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-semibold text-[#000000]">{habit.title}</p>
                      <Badge variant="subtle" className="capitalize">
                        {habit.category}
                      </Badge>
                      {habit.status === "paused" && <Badge variant="sand">Paused</Badge>}
                    </div>
                    {habit.description && (
                      <p className="mt-1 text-xs text-[#000000]">{habit.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={busy}
                      onClick={() => void handleTogglePause(habit)}
                      aria-label={habit.status === "paused" ? "Resume habit" : "Pause habit"}
                    >
                      {habit.status === "paused" ? (
                        <Play className="h-3.5 w-3.5" />
                      ) : (
                        <Pause className="h-3.5 w-3.5" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={busy}
                      onClick={() => void handleDelete(habit.id)}
                      aria-label="Delete habit"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#000000]" />
                    </Button>
                  </div>
                </div>

                {metric && (
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl border border-[#000000] bg-[#FFFFFF] p-2.5 text-center">
                    <div>
                      <p className="text-[10px] text-[#000000]">Today</p>
                      <p className="text-xs font-semibold text-[#000000]">
                        {statusLabel(metric.todayStatus)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#000000]">Streak</p>
                      <p className="inline-flex items-center gap-1 text-xs font-semibold text-[#000000] tabular-nums">
                        <Flame className="h-3 w-3 text-[#000000]" />
                        {metric.currentStreak}d
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#000000]">7d Adherence</p>
                      <p className="text-xs font-semibold text-[#000000] tabular-nums">
                        {metric.adherencePct !== null ? `${metric.adherencePct}%` : "N/A"}
                      </p>
                    </div>
                  </div>
                )}

                {habit.status === "active" && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant={metric?.todayStatus === "completed" ? "default" : "outline"}
                      disabled={busy}
                      onClick={() => void handleCheckIn(habit.id, "completed")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Done
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void handleCheckIn(habit.id, "skipped")}
                    >
                      Skip
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void handleCheckIn(habit.id, "not_completed")}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Missed
                    </Button>
                  </div>
                )}

                {metric && (
                  <p className="mt-2.5 text-[11px] text-[#000000]">{metric.adaptiveMessage}</p>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
