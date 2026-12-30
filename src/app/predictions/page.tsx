"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWellness } from "@/features/wellness/wellness-provider";
import { WeightForecastCard } from "@/features/predictions/components/weight-forecast-card";
import { DemoFallbackBanner } from "@/components/shared/demo-fallback-banner";
import { PREDICTION_DISCLAIMER } from "@/lib/predictions/prediction-safety";
import {
  DEMO_GOAL_PROJECTIONS,
  DEMO_HABIT_FORECAST,
  DEMO_HYDRATION_TREND,
  DEMO_NUTRITION_TREND,
  DEMO_SCENARIO_RESULT,
  DEMO_WEIGHT_FORECAST,
} from "@/lib/demo-fallback";
import type {
  GoalProjectionItem,
  HabitForecast,
  HydrationTrendForecast,
  NutritionTrendForecast,
  PredictionInterpretation,
  ScenarioInput,
  ScenarioResult,
  WeightForecast,
} from "@/lib/predictions/types";

const DEFAULT_SCENARIO: ScenarioInput = {
  proteinTargetDaysPerWeek: 5,
  dailyCalorieDeltaKcal: 0,
  extraWorkoutsPerWeek: 1,
  hydrationTargetDaysPerWeek: 5,
  habitAdherenceBoostPct: 10,
};

export default function PredictionsPage() {
  const { sessionUser } = useWellness();
  const [weight, setWeight] = useState<WeightForecast | null>(null);
  const [nutrition, setNutrition] = useState<NutritionTrendForecast | null>(null);
  const [hydration, setHydration] = useState<HydrationTrendForecast | null>(null);
  const [habits, setHabits] = useState<HabitForecast | null>(null);
  const [goals, setGoals] = useState<GoalProjectionItem[]>([]);
  const [interpretation, setInterpretation] = useState<PredictionInterpretation | null>(null);
  const [scenarioInput, setScenarioInput] = useState<ScenarioInput>(DEFAULT_SCENARIO);
  const [scenarioResult, setScenarioResult] = useState<ScenarioResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!sessionUser) return;
    setLoading(true);
    setError(null);
    try {
      const [wRes, nRes, hyRes, hbRes, gRes] = await Promise.all([
        fetch("/api/predictions/weight"),
        fetch("/api/predictions/nutrition"),
        fetch("/api/predictions/hydration"),
        fetch("/api/predictions/habits"),
        fetch("/api/predictions/goals"),
      ]);
      if (!wRes.ok) {
        setWeight(DEMO_WEIGHT_FORECAST);
        setNutrition(DEMO_NUTRITION_TREND);
        setHydration(DEMO_HYDRATION_TREND);
        setHabits(DEMO_HABIT_FORECAST);
        setGoals(DEMO_GOAL_PROJECTIONS);
        setError("Backend unavailable — showing demo preview forecasts.");
        return;
      }
      const wData = (await wRes.json()) as { weight: WeightForecast };
      const nData = (await nRes.json()) as { nutrition: NutritionTrendForecast };
      const hyData = (await hyRes.json()) as { hydration: HydrationTrendForecast };
      const hbData = (await hbRes.json()) as { habits: HabitForecast };
      const gData = (await gRes.json()) as { goals: GoalProjectionItem[] };
      setWeight(wData.weight);
      setNutrition(nData.nutrition);
      setHydration(hyData.hydration);
      setHabits(hbData.habits);
      setGoals(gData.goals ?? []);
    } catch {
      setWeight(DEMO_WEIGHT_FORECAST);
      setNutrition(DEMO_NUTRITION_TREND);
      setHydration(DEMO_HYDRATION_TREND);
      setHabits(DEMO_HABIT_FORECAST);
      setGoals(DEMO_GOAL_PROJECTIONS);
      setError("Network error — showing demo preview forecasts.");
    } finally {
      setLoading(false);
    }
  }, [sessionUser]);

  const runSimulation = useCallback(
    async (input: ScenarioInput) => {
      if (!sessionUser) return;
      setSimulating(true);
      try {
        const res = await fetch("/api/predictions/scenarios", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (res.ok) {
          const data = (await res.json()) as { scenario: ScenarioResult };
          setScenarioResult(data.scenario);
        } else {
          setScenarioResult(DEMO_SCENARIO_RESULT);
        }
      } catch {
        setScenarioResult(DEMO_SCENARIO_RESULT);
      } finally {
        setSimulating(false);
      }
    },
    [sessionUser]
  );

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (!sessionUser) {
        setWeight(DEMO_WEIGHT_FORECAST);
        setNutrition(DEMO_NUTRITION_TREND);
        setHydration(DEMO_HYDRATION_TREND);
        setHabits(DEMO_HABIT_FORECAST);
        setGoals(DEMO_GOAL_PROJECTIONS);
        setScenarioResult(DEMO_SCENARIO_RESULT);
        return;
      }
      void loadAll();
      void runSimulation(DEFAULT_SCENARIO);
    }, 0);
    return () => window.clearTimeout(id);
  }, [sessionUser, loadAll, runSimulation]);

  const handleExplain = async () => {
    if (!sessionUser || explaining) return;
    setExplaining(true);
    try {
      const res = await fetch("/api/predictions/explain", { method: "POST" });
      if (res.ok) {
        const data = (await res.json()) as { interpretation: PredictionInterpretation };
        setInterpretation(data.interpretation);
      }
    } finally {
      setExplaining(false);
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
            Predictive Health Intelligence
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-[#000000]">{PREDICTION_DISCLAIMER}</p>
        </div>
        {sessionUser && (
          <Button variant="outline" size="sm" disabled={explaining} onClick={() => void handleExplain()}>
            {explaining ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Explain with Groq
          </Button>
        )}
      </div>

      {!sessionUser && (
        <DemoFallbackBanner
          showSignIn
          message="Demo preview — explore forecasts and the What-If simulator, then sign in to track your real progress."
        />
      )}

      {loading && !weight ? (
        <GlassCard className="flex items-center justify-center py-12 text-xs text-[#000000]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Computing deterministic forecasts...
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {error && (
            <div className="lg:col-span-12 flex items-center gap-2 rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-2.5 text-xs text-[#000000]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* AI Interpretation banner */}
          {interpretation && (
            <GlassCard className="lg:col-span-12 bg-[#FFFFFF] from-white ">
              <SectionHeader
                title="AI Trend Interpretation"
                subtitle={
                  interpretation.source === "groq"
                    ? `Explained by Groq (${interpretation.model ?? "live"})`
                    : "Deterministic summary (AI unavailable)"
                }
              />
              <p className="mt-3 text-sm leading-relaxed text-[#000000]">
                {interpretation.overview}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-[#000000] bg-[#FFFFFF] p-3 text-xs text-[#000000]">
                  <p className="font-semibold">Opportunities</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#000000]">
                    {interpretation.opportunities.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-[#000000] bg-[#FFFFFF] p-3 text-xs text-[#000000]">
                  <p className="font-semibold">Cautions</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#000000]">
                    {interpretation.cautions.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </GlassCard>
          )}

          {/* Section 1: Weight Projection */}
          {weight && <WeightForecastCard forecast={weight} />}

          {/* Section 2: Nutrition & Hydration Trends */}
          {nutrition && (
            <GlassCard className="lg:col-span-6">
              <SectionHeader
                title="Nutrition Trend Intelligence"
                subtitle={`${nutrition.daysLogged}/${nutrition.windowDays} days logged (missing days excluded)`}
                action={<Badge variant="subtle">{nutrition.meta.confidence.replace("_", " ")}</Badge>}
              />
              <p className="mt-3 text-xs text-[#000000]">{nutrition.patternSummary}</p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[#000000] bg-[#FFFFFF] p-3">
                  <p className="text-[10px] text-[#000000]">Avg Calories</p>
                  <p className="text-sm font-semibold text-[#000000] tabular-nums">
                    {nutrition.avgDailyCalories !== null ? `${nutrition.avgDailyCalories} kcal` : "No data"}
                  </p>
                </div>
                <div className="rounded-xl border border-[#000000] bg-[#FFFFFF] p-3">
                  <p className="text-[10px] text-[#000000]">Avg Protein</p>
                  <p className="text-sm font-semibold text-[#000000] tabular-nums">
                    {nutrition.avgDailyProteinGrams !== null ? `${nutrition.avgDailyProteinGrams} g` : "No data"}
                  </p>
                </div>
              </div>
            </GlassCard>
          )}

          {hydration && (
            <GlassCard className="lg:col-span-6">
              <SectionHeader
                title="Hydration Trend Intelligence"
                subtitle={`${hydration.daysLogged}/${hydration.windowDays} days logged`}
                action={<Badge variant="subtle">{hydration.meta.confidence.replace("_", " ")}</Badge>}
              />
              <p className="mt-3 text-xs text-[#000000]">{hydration.patternSummary}</p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[#000000] bg-[#FFFFFF] p-3">
                  <p className="text-[10px] text-[#000000]">Avg Recorded</p>
                  <p className="text-sm font-semibold text-[#000000] tabular-nums">
                    {hydration.avgDailyWaterMl !== null ? `${hydration.avgDailyWaterMl} ml` : "No data"}
                  </p>
                </div>
                <div className="rounded-xl border border-[#000000] bg-[#FFFFFF] p-3">
                  <p className="text-[10px] text-[#000000]">Target Hit Rate</p>
                  <p className="text-sm font-semibold text-[#000000] tabular-nums">
                    {hydration.targetHitRatePct !== null ? `${hydration.targetHitRatePct}%` : "No data"}
                  </p>
                </div>
              </div>
            </GlassCard>
          )}

          {/* Section 3: What-If Scenario Simulator */}
          <GlassCard className="lg:col-span-12">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <SectionHeader
                title="What-If Scenario Simulator"
                subtitle="Hypothetical exploration only — never modifies your real FitOS records"
              />
              <div className="flex items-center gap-2">
                <Badge variant="sand">Hypothetical</Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setScenarioInput(DEFAULT_SCENARIO);
                    void runSimulation(DEFAULT_SCENARIO);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
                <Button size="sm" disabled={simulating} onClick={() => void runSimulation(scenarioInput)}>
                  <RefreshCw className={simulating ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
                  Simulate
                </Button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-5">
                <label className="block text-xs text-[#000000]">
                  <span className="flex justify-between">
                    <span>Daily calorie shift</span>
                    <span className="font-semibold tabular-nums">
                      {scenarioInput.dailyCalorieDeltaKcal > 0 ? "+" : ""}
                      {scenarioInput.dailyCalorieDeltaKcal} kcal
                    </span>
                  </span>
                  <input
                    type="range"
                    min={-500}
                    max={500}
                    step={50}
                    value={scenarioInput.dailyCalorieDeltaKcal}
                    onChange={(e) =>
                      setScenarioInput((p) => ({
                        ...p,
                        dailyCalorieDeltaKcal: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full accent-[#000000]"
                  />
                </label>

                <label className="block text-xs text-[#000000]">
                  <span className="flex justify-between">
                    <span>Protein target days / week</span>
                    <span className="font-semibold tabular-nums">
                      {scenarioInput.proteinTargetDaysPerWeek}/7
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={7}
                    value={scenarioInput.proteinTargetDaysPerWeek}
                    onChange={(e) =>
                      setScenarioInput((p) => ({
                        ...p,
                        proteinTargetDaysPerWeek: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full accent-[#000000]"
                  />
                </label>

                <label className="block text-xs text-[#000000]">
                  <span className="flex justify-between">
                    <span>Extra workouts / week</span>
                    <span className="font-semibold tabular-nums">
                      +{scenarioInput.extraWorkoutsPerWeek}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    value={scenarioInput.extraWorkoutsPerWeek}
                    onChange={(e) =>
                      setScenarioInput((p) => ({
                        ...p,
                        extraWorkoutsPerWeek: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full accent-[#000000]"
                  />
                </label>

                <label className="block text-xs text-[#000000]">
                  <span className="flex justify-between">
                    <span>Hydration target days / week</span>
                    <span className="font-semibold tabular-nums">
                      {scenarioInput.hydrationTargetDaysPerWeek}/7
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={7}
                    value={scenarioInput.hydrationTargetDaysPerWeek}
                    onChange={(e) =>
                      setScenarioInput((p) => ({
                        ...p,
                        hydrationTargetDaysPerWeek: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full accent-[#000000]"
                  />
                </label>
              </div>

              <div className="lg:col-span-7">
                {scenarioResult && (
                  <div className="overflow-x-auto rounded-2xl border border-[#000000] bg-[#FFFFFF]">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#000000] text-[#000000]">
                          <th className="px-3 py-2 font-medium">Metric</th>
                          <th className="px-3 py-2 font-medium">Baseline</th>
                          <th className="px-3 py-2 font-medium">Scenario</th>
                          <th className="px-3 py-2 font-medium">Delta</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#000000]/[0.06]">
                        {scenarioResult.rows.map((row) => (
                          <tr key={row.metric}>
                            <td className="px-3 py-2 font-medium text-[#000000]">{row.metric}</td>
                            <td className="px-3 py-2 text-[#000000] tabular-nums">{row.baseline}</td>
                            <td className="px-3 py-2 font-semibold text-[#000000] tabular-nums">
                              {row.hypothetical}
                            </td>
                            <td className="px-3 py-2 text-[#000000] tabular-nums">{row.deltaLabel}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {scenarioResult && (
                  <p className="mt-2.5 text-[11px] text-[#000000]">
                    {scenarioResult.qualitativeNote}
                  </p>
                )}
              </div>
            </div>
          </GlassCard>

          {/* Section 4: Habit & Goal Projections */}
          {habits && (
            <GlassCard className="lg:col-span-6">
              <SectionHeader title="Habit Consistency Forecast" subtitle={habits.summaryText} />
              <div className="mt-3 space-y-2">
                {habits.items.length === 0 ? (
                  <p className="text-xs text-[#000000]">No active habits yet.</p>
                ) : (
                  habits.items.slice(0, 4).map((item) => (
                    <div key={item.habitId} className="rounded-xl border border-[#000000] bg-[#FFFFFF] p-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#000000]">{item.title}</span>
                        <span className="tabular-nums text-[#000000]">
                          {item.adherencePct !== null ? `${item.adherencePct}%` : "N/A"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#000000]">{item.trajectoryNote}</p>
                    </div>
                  ))
                )}
              </div>
            </GlassCard>
          )}

          <GlassCard className="lg:col-span-6">
            <SectionHeader title="Goal Achievement Projections" subtitle="Active goals only" />
            <div className="mt-3 space-y-2">
              {goals.length === 0 ? (
                <p className="text-xs text-[#000000]">
                  Create goals on <Link href="/goals" className="underline">Goals</Link> to see trajectories.
                </p>
              ) : (
                goals.slice(0, 4).map((g) => (
                  <div key={g.goalId} className="rounded-xl border border-[#000000] bg-[#FFFFFF] p-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#000000]">{g.title}</span>
                      <Badge variant="subtle">{g.supported ? g.confidence.replace("_", " ") : "No forecast"}</Badge>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#000000]">{g.trajectoryLabel}</p>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </div>
      )}
    </AppShell>
  );
}
