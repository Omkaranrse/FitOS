import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateDailyIntelligenceSummary } from "../src/lib/intelligence/insight-generator";
import { generateWeeklyHealthReport } from "../src/lib/intelligence/weekly-analysis";
import { interpretDailyInsightsWithAI } from "../src/lib/intelligence/ai-insight-interpreter";
import { safePctChange, sanitizeNarrativeText } from "../src/lib/intelligence/insight-safety";
import type { AIProvider } from "../src/lib/ai/types";
import type { IntelligenceDataSnapshot } from "../src/lib/intelligence/types";

const BASE_PROFILE = {
  targetCalories: 2000,
  proteinGrams: 120,
  carbsGrams: 220,
  fatGrams: 65,
  waterMl: 2500,
  dailySteps: 9000,
  sleepHours: 8,
  targetWeightKg: 70,
};

function makeSnapshot(overrides: Partial<IntelligenceDataSnapshot> = {}): IntelligenceDataSnapshot {
  return {
    dateKey: "2026-12-30",
    profile: BASE_PROFILE,
    meals: [],
    hydrations: [],
    weights: [],
    workouts: [],
    sleeps: [],
    ...overrides,
  };
}

describe("Health Intelligence Engine — deterministic calculations", () => {
  it("detects protein gap accurately from logged meals", () => {
    const summary = generateDailyIntelligenceSummary(
      makeSnapshot({
        meals: [
          {
            localDateKey: "2026-12-30",
            mealType: "breakfast",
            calories: 500,
            protein: 32,
            carbs: 55,
            fat: 14,
            fiber: 6,
          },
          {
            localDateKey: "2026-12-30",
            mealType: "lunch",
            calories: 650,
            protein: 30,
            carbs: 72,
            fat: 18,
            fiber: 8,
          },
        ],
      })
    );

    assert.equal(summary.nutrition.available, true);
    assert.equal(summary.nutrition.caloriesConsumed, 1150);
    assert.equal(summary.nutrition.proteinGrams, 62);
    assert.equal(summary.nutrition.proteinRemainingGrams, 58);
    assert.equal(summary.nutrition.proteinPct, 52);
    assert.ok(summary.topInsights.some((i) => i.title.includes("Protein intake below")));
    assert.ok(summary.nextBestActions.length <= 3);
  });

  it("handles missing records without fabricating values or zero-baseline wins", () => {
    const summary = generateDailyIntelligenceSummary(makeSnapshot());

    assert.equal(summary.dataAvailability.nutrition, false);
    assert.equal(summary.dataAvailability.hydration, false);
    assert.equal(summary.dataAvailability.sleep, false);
    assert.equal(summary.dataAvailability.steps, false);
    assert.equal(summary.wins.length, 0);
    assert.ok(summary.dataGaps.some((g) => g.includes("sleep")));
    assert.ok(summary.dataGaps.some((g) => g.includes("step")));
  });

  it("does not claim a weight trend with fewer than 3 weigh-ins", () => {
    const summary = generateDailyIntelligenceSummary(
      makeSnapshot({
        weights: [
          { localDateKey: "2026-12-30", weightKg: 74.2 },
          { localDateKey: "2026-12-28", weightKg: 74.6 },
        ],
      })
    );

    assert.equal(summary.weight.available, true);
    assert.equal(summary.weight.sufficientForTrend, false);
    assert.ok(summary.weight.insights[0]?.title.includes("More weigh-ins needed"));
  });

  it("computes weekly averages and returns null for zero-baseline percentage changes", () => {
    assert.equal(safePctChange(1800, 0), null);
    assert.equal(safePctChange(1800, null), null);
    assert.equal(safePctChange(2200, 2000), 10);

    const report = generateWeeklyHealthReport(
      makeSnapshot({
        meals: [
          {
            localDateKey: "2026-12-30",
            mealType: "lunch",
            calories: 1800,
            protein: 110,
            carbs: 190,
            fat: 55,
            fiber: 22,
          },
          {
            localDateKey: "2026-12-29",
            mealType: "lunch",
            calories: 2000,
            protein: 120,
            carbs: 210,
            fat: 60,
            fiber: 25,
          },
        ],
        hydrations: [{ localDateKey: "2026-12-30", amountMl: 2400 }],
        workouts: [
          {
            localDateKey: "2026-12-30",
            title: "Upper Body",
            type: "strength",
            durationMin: 45,
            caloriesBurned: 260,
            intensity: "moderate",
          },
        ],
      })
    );

    assert.equal(report.currentPeriod.nutritionDaysLogged, 2);
    assert.equal(report.currentPeriod.avgDailyCalories, 1900);
    assert.equal(report.comparisons.caloriesPctChange, null); // no previous week baseline
    assert.equal(report.dailySeries.length, 7);
    const unloggedDay = report.dailySeries.find((d) => d.dateKey === "2026-12-25");
    assert.equal(unloggedDay?.calories, null);
  });
});

describe("Health Intelligence Engine — AI interpretation & safety", () => {
  it("sanitizes unsafe medical language from AI narratives", () => {
    const safe = sanitizeNarrativeText(
      "This may diagnose a deficiency and you need medication.",
      "Safe fallback text."
    );
    assert.equal(safe, "Safe fallback text.");
  });

  it("falls back cleanly to deterministic explanation when Groq fails", async () => {
    const failingProvider: AIProvider = {
      name: "groq",
      async generateResponse() {
        throw new Error("Groq rate limit reached.");
      },
    };
    const summary = generateDailyIntelligenceSummary(
      makeSnapshot({
        meals: [
          {
            localDateKey: "2026-12-30",
            mealType: "dinner",
            calories: 900,
            protein: 50,
            carbs: 90,
            fat: 25,
            fiber: 10,
          },
        ],
      })
    );

    const result = await interpretDailyInsightsWithAI(summary, failingProvider);
    assert.equal(result.source, "deterministic-fallback");
    assert.ok(result.fallbackReason?.includes("rate limit"));
    assert.ok(result.overview.includes("900 kcal"));
  });

  it("parses grounded Groq JSON output accurately", async () => {
    const mockProvider: AIProvider = {
      name: "groq",
      async generateResponse() {
        return {
          provider: "groq",
          model: "openai/gpt-oss-120b",
          content: JSON.stringify({
            overview: "You logged 900 kcal and 50 g protein so far today.",
            highlights: [],
          }),
        };
      },
    };
    const summary = generateDailyIntelligenceSummary(
      makeSnapshot({
        meals: [
          {
            localDateKey: "2026-12-30",
            mealType: "dinner",
            calories: 900,
            protein: 50,
            carbs: 90,
            fat: 25,
            fiber: 10,
          },
        ],
      })
    );

    const result = await interpretDailyInsightsWithAI(summary, mockProvider);
    assert.equal(result.source, "groq");
    assert.equal(result.model, "openai/gpt-oss-120b");
    assert.equal(result.overview, "You logged 900 kcal and 50 g protein so far today.");
  });
});
