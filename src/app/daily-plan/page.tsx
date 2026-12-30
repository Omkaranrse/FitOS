"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Droplets,
  Flame,
  Loader2,
  Moon,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWellness } from "@/features/wellness/wellness-provider";
import { AssistantActionsPanel } from "@/features/assistant/components/assistant-actions-panel";
import { DemoFallbackBanner } from "@/components/shared/demo-fallback-banner";
import { DEMO_DAILY_PLAN, DEMO_RECOMMENDATIONS } from "@/lib/demo-fallback";
import type {
  FeedbackType,
  RankedRecommendation,
  UnifiedDailyPlan,
} from "@/lib/personalization/types";

export default function DailyPlanPage() {
  const { sessionUser, todayDateKey } = useWellness();
  const [plan, setPlan] = useState<UnifiedDailyPlan | null>(null);
  const [recs, setRecs] = useState<RankedRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [usingDemo, setUsingDemo] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  const loadPlan = useCallback(async () => {
    if (!sessionUser) return;
    setLoading(true);
    setUsingDemo(false);
    try {
      const [planRes, recRes] = await Promise.all([
        fetch(`/api/daily-plan?dateKey=${encodeURIComponent(todayDateKey)}`),
        fetch("/api/personalization/recommendations"),
      ]);
      if (planRes.ok) {
        const d = (await planRes.json()) as { dailyPlan: UnifiedDailyPlan };
        setPlan(d.dailyPlan);
      } else {
        setPlan(DEMO_DAILY_PLAN);
        setUsingDemo(true);
      }
      if (recRes.ok) {
        const r = (await recRes.json()) as { recommendations: RankedRecommendation[] };
        setRecs(r.recommendations ?? []);
      } else {
        setRecs(DEMO_RECOMMENDATIONS);
        setUsingDemo(true);
      }
    } catch {
      setPlan(DEMO_DAILY_PLAN);
      setRecs(DEMO_RECOMMENDATIONS);
      setUsingDemo(true);
    } finally {
      setLoading(false);
    }
  }, [sessionUser, todayDateKey]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadPlan();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadPlan]);

  const sendFeedback = async (recKey: string, feedbackType: FeedbackType) => {
    const res = await fetch(
      `/api/personalization/recommendations/${encodeURIComponent(recKey)}/feedback`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedbackType }),
      }
    );
    if (res.ok) {
      setFeedbackNotice("Preference saved — ranking updated.");
      window.setTimeout(() => setFeedbackNotice(null), 2200);
      void loadPlan();
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
            Unified Daily Plan
          </h1>
          <p className="mt-1 text-sm text-[#000000]">
            One coherent view across priorities, meals, hydration, movement, habits, and recovery.
          </p>
        </div>
        {feedbackNotice && <Badge variant="default">{feedbackNotice}</Badge>}
      </div>

      {usingDemo && <DemoFallbackBanner />}

      {!sessionUser ? (
        <GlassCard className="py-10 text-center">
          <p className="text-sm font-semibold text-[#000000]">
            Sign in to generate your personalized daily plan
          </p>
          <p className="mt-1 text-xs text-[#000000]">
            Unified daily planning reads your real PostgreSQL goals, habits, meals, and preferences.
          </p>
          <Button asChild className="mt-4">
            <Link href="/login">Sign In</Link>
          </Button>
        </GlassCard>
      ) : loading && !plan ? (
        <GlassCard className="flex items-center justify-center py-12 text-xs text-[#000000]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Assembling your unified daily plan...
        </GlassCard>
      ) : (
        plan && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <AssistantActionsPanel onChanged={() => void loadPlan()} />

            {/* Priorities */}
            <GlassCard className="lg:col-span-12">
              <SectionHeader
                title="Today's Top Priorities"
                subtitle="Deterministic ranking capped at 3 high-signal focus areas"
              />
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                {plan.priorities.length === 0 ? (
                  <p className="text-xs text-[#000000]">
                    No urgent priorities yet. Add a habit or log a meal to personalize today.
                  </p>
                ) : (
                  plan.priorities.map((item) => (
                    <Link
                      key={item.id}
                      href={item.destination}
                      className="flex items-start gap-2.5 rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3.5 transition-colors hover:bg-[#FFFFFF]"
                    >
                      {item.completed ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#000000]" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#000000]" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#000000]">{item.title}</p>
                        <p className="mt-0.5 text-[11px] text-[#000000]">{item.subtitle}</p>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#000000]" />
                    </Link>
                  ))
                )}
              </div>
            </GlassCard>

            {/* Nutrition + Meal Suggestions */}
            <GlassCard className="lg:col-span-8">
              <SectionHeader
                title="Nutrition & Personalized Suggestions"
                subtitle={`${plan.nutrition.caloriesConsumed} / ${plan.nutrition.calorieTarget ?? "—"} kcal · ${plan.nutrition.proteinGrams} / ${plan.nutrition.proteinTarget ?? "—"} g protein`}
                action={
                  <Button asChild size="sm" variant="outline">
                    <Link href="/nutrition">
                      <Flame className="h-3.5 w-3.5" />
                      Log Meal
                    </Link>
                  </Button>
                }
              />

              {plan.nutrition.plannedMeals.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#000000]">
                    Planned Today
                  </p>
                  {plan.nutrition.plannedMeals.map((pm) => (
                    <div
                      key={pm.id}
                      className="flex items-center justify-between rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-[#000000]">{pm.title}</span>
                      <span className="text-[#000000] tabular-nums">
                        {pm.calories} kcal · {pm.isPrepared ? "Prepared" : pm.mealType}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#000000]">
                  Catalog Matches (Dietary &amp; Dislike Safe)
                </p>
                <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {plan.nutrition.suggestions.map((s) => (
                    <Link
                      key={s.recipeId}
                      href="/meal-planner"
                      className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3 transition-colors hover:bg-[#FFFFFF]"
                    >
                      <p className="text-xs font-semibold text-[#000000]">{s.title}</p>
                      <p className="mt-1 text-[11px] font-medium text-[#000000] tabular-nums">
                        {s.calories} kcal · {s.protein} g P
                      </p>
                      <p className="mt-1 text-[10.5px] leading-snug text-[#000000]">
                        {s.fitReason}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            </GlassCard>

            {/* Hydration + Movement + Recovery */}
            <div className="space-y-5 lg:col-span-4">
              <GlassCard>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#000000]">
                    <Droplets className="h-4 w-4 text-[#000000]" />
                    Hydration
                  </div>
                  <Link href="/water" className="text-xs text-[#000000] hover:underline">
                    Open →
                  </Link>
                </div>
                <p className="mt-2 text-lg font-semibold text-[#000000] tabular-nums">
                  {plan.hydration.waterMlToday} / {plan.hydration.targetMl ?? "—"} ml
                </p>
                <p className="text-[11px] text-[#000000]">
                  {plan.hydration.completionPct !== null
                    ? `${plan.hydration.completionPct}% of daily target`
                    : "No water target set"}
                </p>
              </GlassCard>

              <GlassCard>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#000000]">
                    <Activity className="h-4 w-4 text-[#000000]" />
                    Movement
                  </div>
                  <Link href="/activity" className="text-xs text-[#000000] hover:underline">
                    Open →
                  </Link>
                </div>
                <p className="mt-2 text-lg font-semibold text-[#000000] tabular-nums">
                  {plan.movement.workoutsToday} today · {plan.movement.workoutsLast7Days} (7d)
                </p>
                <p className="text-[11px] text-[#000000]">
                  {plan.movement.minutesLast7Days} active min logged · steps unavailable
                </p>
              </GlassCard>

              <GlassCard>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#000000]">
                    <Moon className="h-4 w-4 text-[#000000]" />
                    Recovery
                  </div>
                  <Link href="/sleep" className="text-xs text-[#000000] hover:underline">
                    Open →
                  </Link>
                </div>
                <p className="mt-2 text-lg font-semibold text-[#000000] tabular-nums">
                  {plan.recovery.sleepAvailable && plan.recovery.latestDurationHours !== null
                    ? `${plan.recovery.latestDurationHours} h`
                    : "No sleep log"}
                </p>
                <p className="text-[11px] text-[#000000]">
                  Target: {plan.recovery.targetHours ?? "—"} h
                </p>
              </GlassCard>
            </div>

            {/* Recommendations with Feedback Loop */}
            {recs.length > 0 && (
              <GlassCard className="lg:col-span-12">
                <SectionHeader
                  title="Context-Aware Recommendations"
                  subtitle="Your feedback updates future deterministic ranking"
                />
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                  {recs.map((rec) => (
                    <div
                      key={rec.key}
                      className="flex flex-col justify-between rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3.5"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#000000]">{rec.title}</p>
                        <p className="mt-1 text-[11px] text-[#000000]">{rec.reason}</p>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void sendFeedback(rec.key, "helpful")}
                            aria-label="Helpful"
                          >
                            <ThumbsUp className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void sendFeedback(rec.key, "not_interested")}
                            aria-label="Not interested"
                          >
                            <ThumbsDown className="h-3 w-3" />
                          </Button>
                        </div>
                        <Link
                          href={rec.destination}
                          className="text-[11px] font-medium text-[#000000] hover:underline"
                        >
                          Open →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}
          </div>
        )
      )}
    </AppShell>
  );
}
