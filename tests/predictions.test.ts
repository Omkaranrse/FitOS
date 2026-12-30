import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeWeightForecast } from "../src/lib/predictions/weight-forecast";
import { computeNutritionForecast } from "../src/lib/predictions/nutrition-forecast";
import { computeHydrationForecast } from "../src/lib/predictions/hydration-forecast";
import { simulateWhatIfScenario } from "../src/lib/predictions/scenario-simulator";
import { clampScenarioInput } from "../src/lib/predictions/prediction-safety";
import { interpretPredictionsWithAI } from "../src/lib/predictions/prediction-interpreter";
import { computeHabitForecast } from "../src/lib/predictions/habit-forecast";
import type { AIProvider } from "../src/lib/ai/types";

describe("Weight forecasting — conservative OLS & uncertainty", () => {
  it("returns insufficient_data with fewer than 3 weigh-ins", () => {
    const f = computeWeightForecast({
      history: [
        { dateKey: "2026-12-28", weightKg: 75 },
        { dateKey: "2026-12-30", weightKg: 74.6 },
      ],
      targetWeightKg: 70,
      referenceDateKey: "2026-12-30",
    });
    assert.equal(f.available, false);
    assert.equal(f.meta.confidence, "insufficient_data");
    assert.equal(f.projections.d30.length, 0);
  });

  it("caps aggressive slopes and produces expanding uncertainty bands", () => {
    const f = computeWeightForecast({
      history: [
        { dateKey: "2026-12-01", weightKg: 80.0 },
        { dateKey: "2026-12-08", weightKg: 77.0 },
        { dateKey: "2026-12-15", weightKg: 74.0 },
        { dateKey: "2026-12-22", weightKg: 71.0 },
      ],
      targetWeightKg: 68,
      referenceDateKey: "2026-12-22",
    });
    assert.equal(f.available, true);
    assert.equal(f.slopeKgPerWeek, -1); // capped safely at -1.0 kg/wk
    const est7 = f.horizonSummary["7d"]!;
    const est90 = f.horizonSummary["90d"]!;
    assert.ok(est90.highKg - est90.lowKg > est7.highKg - est7.lowKg);
  });
});

describe("Nutrition & hydration trend intelligence", () => {
  it("excludes missing days from averages instead of treating them as zero", () => {
    const n = computeNutritionForecast({
      dailyEntries: [
        { dateKey: "2026-12-29", calories: 2000, protein: 120, carbs: 220, fat: 65 },
        { dateKey: "2026-12-30", calories: 1800, protein: 100, carbs: 200, fat: 60 },
      ],
      windowDays: 14,
      calorieTarget: 2000,
      proteinTarget: 120,
    });
    assert.equal(n.avgDailyCalories, 1900);
    assert.equal(n.daysLogged, 2);
    assert.equal(n.loggingConsistencyPct, 14);
  });

  it("reports unavailable hydration without claiming dehydration", () => {
    const h = computeHydrationForecast({
      dailyEntries: [],
      windowDays: 14,
      targetMl: 2500,
      recent7dAvgMl: null,
      prev7dAvgMl: null,
    });
    assert.equal(h.available, false);
    assert.equal(h.meta.confidence, "insufficient_data");
    assert.ok(h.patternSummary.includes("do not indicate dehydration"));
  });
});

describe("What-If Scenario Simulator & AI fallback", () => {
  it("clamps unsafe extreme scenario inputs safely", () => {
    const clamped = clampScenarioInput({
      proteinTargetDaysPerWeek: 12,
      dailyCalorieDeltaKcal: -2000,
      extraWorkoutsPerWeek: 10,
      hydrationTargetDaysPerWeek: -1,
      habitAdherenceBoostPct: 99,
    });
    assert.equal(clamped.dailyCalorieDeltaKcal, -500);
    assert.equal(clamped.extraWorkoutsPerWeek, 4);
    assert.equal(clamped.proteinTargetDaysPerWeek, 7);
    assert.equal(clamped.hydrationTargetDaysPerWeek, 0);
    assert.equal(clamped.habitAdherenceBoostPct, 40);
  });

  it("marks every simulation strictly hypothetical and falls back on Groq failure", async () => {
    const sim = simulateWhatIfScenario({
      input: {
        proteinTargetDaysPerWeek: 6,
        dailyCalorieDeltaKcal: -200,
        extraWorkoutsPerWeek: 1,
        hydrationTargetDaysPerWeek: 6,
        habitAdherenceBoostPct: 15,
      },
      baselineCalories: 2100,
      baselineProteinHitRatePct: 50,
      baselineWorkoutsPerWeek: 2,
      baselineHydrationHitRatePct: 50,
      baselineHabitAdherencePct: 60,
    });
    assert.equal(sim.hypothetical, true);
    assert.equal(sim.rows.length, 5);

    const weight = computeWeightForecast({
      history: [],
      targetWeightKg: 70,
      referenceDateKey: "2026-12-30",
    });
    const nutrition = computeNutritionForecast({
      dailyEntries: [],
      windowDays: 14,
      calorieTarget: 2000,
      proteinTarget: 120,
    });
    const hydration = computeHydrationForecast({
      dailyEntries: [],
      windowDays: 14,
      targetMl: 2500,
      recent7dAvgMl: null,
      prev7dAvgMl: null,
    });
    const habits = computeHabitForecast([]);

    const failingProvider: AIProvider = {
      name: "groq",
      async generateResponse() {
        throw new Error("Groq 429 rate limit");
      },
    };
    const interp = await interpretPredictionsWithAI(
      { weight, nutrition, hydration, habits },
      failingProvider
    );
    assert.equal(interp.source, "deterministic-fallback");
    assert.ok(interp.fallbackReason?.includes("429"));
  });
});
