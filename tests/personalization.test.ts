import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveEffectivePreferences } from "../src/lib/personalization/preference-engine";
import { rankRecommendations } from "../src/lib/personalization/recommendation-ranker";
import { suggestPersonalizedMeals } from "../src/lib/personalization/meal-personalizer";
import { buildUnifiedDailyPlan } from "../src/lib/personalization/daily-planner";
import { generateDailyIntelligenceSummary } from "../src/lib/intelligence/insight-generator";
import type { HealthInsightCandidate } from "../src/lib/intelligence/types";

describe("Personalization & AI Memory — preference precedence", () => {
  it("gives explicit preferences priority over inferred patterns", () => {
    const effective = resolveEffectivePreferences({
      items: [
        {
          id: "1",
          key: "coaching_tone",
          value: "encouraging",
          source: "behavior",
          confidence: 0.7,
          isExplicit: false,
          enabled: true,
          updatedAt: "2026-12-30T00:00:00.000Z",
        },
        {
          id: "2",
          key: "coaching_tone",
          value: "direct",
          source: "user",
          confidence: 1,
          isExplicit: true,
          enabled: true,
          updatedAt: "2026-12-30T01:00:00.000Z",
        },
      ],
    });
    assert.equal(effective.coachingTone, "direct");
  });

  it("ignores inferred memories when behavioral personalization is disabled", () => {
    const effective = resolveEffectivePreferences({
      items: [
        {
          id: "1",
          key: "behavioral_personalization_enabled",
          value: false,
          source: "user",
          confidence: 1,
          isExplicit: true,
          enabled: true,
          updatedAt: "2026-12-30T00:00:00.000Z",
        },
        {
          id: "2",
          key: "preferred_workout_types",
          value: ["running"],
          source: "inferred",
          confidence: 0.8,
          isExplicit: false,
          enabled: true,
          updatedAt: "2026-12-30T00:00:00.000Z",
        },
      ],
    });
    assert.equal(effective.behavioralPersonalizationEnabled, false);
    assert.deepEqual(effective.preferredWorkoutTypes, []);
  });
});

describe("Recommendation Ranker & Feedback Loop", () => {
  const candidates: HealthInsightCandidate[] = [
    {
      id: "rec-a",
      category: "nutrition",
      title: "Protein gap",
      factualSummary: "Below target",
      priority: "high",
      evidence: ["60g/120g"],
      destination: "/nutrition",
    },
    {
      id: "rec-b",
      category: "hydration",
      title: "Water cue",
      factualSummary: "Low logs",
      priority: "medium",
      evidence: ["1 log"],
      destination: "/water",
    },
    {
      id: "rec-c",
      category: "sleep",
      title: "Track sleep",
      factualSummary: "Missing logs",
      priority: "low",
      evidence: ["0 logs"],
      destination: "/sleep",
    },
  ];

  it("suppresses rejected/completed recommendations and boosts helpful items", () => {
    const ranked = rankRecommendations({
      candidates,
      feedbackByKey: {
        "rec-a": "not_interested",
        "rec-b": "helpful",
      },
      limit: 3,
    });
    assert.ok(!ranked.some((r) => r.key === "rec-a"));
    assert.equal(ranked[0]?.key, "rec-b");
  });
});

describe("Meal Personalization & Unified Daily Plan", () => {
  it("filters real catalog recipes safely by dietary preference and dislikes", () => {
    const meals = suggestPersonalizedMeals({
      foodPreference: "vegan",
      allergies: ["peanut"],
      dislikedFoods: ["tofu"],
      proteinRemainingGrams: 40,
      limit: 3,
    });
    assert.ok(meals.length > 0);
    for (const m of meals) {
      assert.ok(!m.title.toLowerCase().includes("tofu"));
      assert.ok(m.calories > 0);
    }
  });

  it("builds a unified daily plan capping priorities at 3 and respecting rest days", () => {
    const summary = generateDailyIntelligenceSummary({
      dateKey: "2026-12-30",
      profile: {
        targetCalories: 2000,
        proteinGrams: 120,
        carbsGrams: 220,
        fatGrams: 65,
        waterMl: 2500,
        dailySteps: 9000,
        sleepHours: 8,
      },
      meals: [],
      hydrations: [],
      weights: [],
      workouts: [],
      sleeps: [],
    });

    const plan = buildUnifiedDailyPlan({
      dateKey: "2026-12-30",
      actionPlan: [
        {
          id: "a1",
          title: "P1",
          subtitle: "",
          category: "hydration",
          source: "habit",
          destination: "/habits",
          completed: false,
          status: "not_recorded",
        },
        {
          id: "a2",
          title: "P2",
          subtitle: "",
          category: "protein",
          source: "intelligence",
          destination: "/nutrition",
          completed: false,
          status: "pending",
        },
        {
          id: "a3",
          title: "P3",
          subtitle: "",
          category: "sleep",
          source: "intelligence",
          destination: "/sleep",
          completed: false,
          status: "pending",
        },
        {
          id: "a4",
          title: "P4",
          subtitle: "",
          category: "activity",
          source: "intelligence",
          destination: "/activity",
          completed: false,
          status: "pending",
        },
      ],
      summary,
      habitMetrics: [],
      plannedMeals: [],
      mealSuggestions: [],
    });

    assert.equal(plan.priorities.length, 3);
    assert.equal(plan.movement.stepsAvailable, false);
  });
});
