import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateHabitMetrics, resolveCheckInStatus } from "../src/lib/coaching/habit-calculator";
import { generateHabitRecommendations } from "../src/lib/coaching/recommendation-engine";
import { buildDailyActionPlan } from "../src/lib/coaching/daily-action-plan";
import { buildWeeklyCoachingReview } from "../src/lib/coaching/weekly-coaching-review";
import { interpretWeeklyReviewWithAI } from "../src/lib/coaching/coaching-interpreter";
import { createGoalSchema } from "../src/lib/coaching/schemas";
import { generateDailyIntelligenceSummary } from "../src/lib/intelligence/insight-generator";
import type { AIProvider } from "../src/lib/ai/types";
import type { HabitCheckInRecord, HabitRecord } from "../src/lib/coaching/types";

const BASE_HABIT: HabitRecord = {
  id: "habit-1",
  title: "Morning water glass",
  description: "Drink 300 ml upon waking",
  category: "hydration",
  frequency: "daily",
  schedule: null,
  targetValue: 1,
  unit: "glass",
  preferredTime: "07:30",
  startDateKey: "2026-12-20",
  status: "active",
  createdAt: "2026-12-20T00:00:00.000Z",
  updatedAt: "2026-12-20T00:00:00.000Z",
};

function ci(dateKey: string, status: HabitCheckInRecord["status"]): HabitCheckInRecord {
  return {
    id: `ci-${dateKey}`,
    habitId: "habit-1",
    dateKey,
    status,
    actualValue: null,
    note: null,
    completedAt: status === "completed" ? `${dateKey}T08:00:00.000Z` : null,
  };
}

describe("Habit Calculator — deterministic schedules & streaks", () => {
  it("distinguishes unrecorded days from missed days and rest days", () => {
    const weekdayHabit: HabitRecord = {
      ...BASE_HABIT,
      frequency: "weekdays",
      schedule: { daysOfWeek: [1, 2, 3, 4, 5] },
    };
    // 2026-12-27 is a Sunday (0)
    assert.equal(resolveCheckInStatus(weekdayHabit, "2026-12-27"), "rest_day");
    // 2026-12-28 is a Monday (1)
    assert.equal(resolveCheckInStatus(weekdayHabit, "2026-12-28"), "not_recorded");
  });

  it("calculates currentStreak, bestStreak, and adherence accurately", () => {
    const checkIns = [
      ci("2026-12-30", "completed"),
      ci("2026-12-29", "completed"),
      ci("2026-12-28", "skipped"), // skipped preserves streak
      ci("2026-12-27", "completed"),
      ci("2026-12-26", "not_completed"),
    ];

    const m = calculateHabitMetrics({
      habit: BASE_HABIT,
      checkIns,
      dateKey: "2026-12-30",
    });

    assert.equal(m.completedDaysLast7, 3);
    assert.equal(m.skippedDaysLast7, 1);
    assert.equal(m.missedDaysLast7, 1);
    assert.equal(m.notRecordedDaysLast7, 2);
    assert.equal(m.currentStreak, 3);
    assert.equal(m.bestStreak, 3);
    assert.equal(m.adherencePct, Math.round((3 / 7) * 100));
  });

  it("returns insufficient_data when no check-ins exist (never treats unrecorded as failure)", () => {
    const m = calculateHabitMetrics({
      habit: BASE_HABIT,
      checkIns: [],
      dateKey: "2026-12-30",
    });
    assert.equal(m.adherencePct, null);
    assert.equal(m.missedDaysLast7, 0);
    assert.equal(m.notRecordedDaysLast7, 7);
    assert.equal(m.adaptiveHint, "insufficient_data");
  });
});

describe("Goals validation & Adaptive Coaching", () => {
  it("rejects invalid non-positive goal targets", () => {
    const invalid = createGoalSchema.safeParse({
      title: "Drink water",
      category: "hydration",
      targetValue: -100,
    });
    assert.equal(invalid.success, false);
  });

  it("generates at most 3 evidence-based habit recommendations and skips existing categories", () => {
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
      meals: [
        {
          localDateKey: "2026-12-30",
          mealType: "lunch",
          calories: 600,
          protein: 30,
          carbs: 70,
          fat: 18,
          fiber: 6,
        },
      ],
      hydrations: [],
      weights: [],
      workouts: [],
      sleeps: [],
    });

    const recs = generateHabitRecommendations({
      summary,
      existingHabits: [BASE_HABIT], // already has hydration habit
      foodPreference: "vegetarian",
    });

    assert.ok(recs.length <= 3);
    assert.ok(!recs.some((r) => r.category === "hydration"));
    assert.ok(recs.some((r) => r.category === "protein"));
  });

  it("builds a capped 5-item daily action plan respecting rest days", () => {
    const summary = generateDailyIntelligenceSummary({
      dateKey: "2026-12-27", // Sunday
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
    const weekdayHabit: HabitRecord = {
      ...BASE_HABIT,
      frequency: "weekdays",
      schedule: { daysOfWeek: [1, 2, 3, 4, 5] },
    };
    const metrics = [
      calculateHabitMetrics({ habit: weekdayHabit, checkIns: [], dateKey: "2026-12-27" }),
    ];
    const plan = buildDailyActionPlan({
      habits: [weekdayHabit],
      habitMetrics: metrics,
      summary,
      maxItems: 5,
    });
    assert.ok(plan.length <= 5);
    assert.ok(!plan.some((p) => p.habitId === weekdayHabit.id));
  });

  it("falls back cleanly to deterministic weekly coaching review when Groq fails", async () => {
    const review = buildWeeklyCoachingReview({
      weekEndKey: "2026-12-30",
      goals: [],
      habits: [BASE_HABIT],
      checkIns: [ci("2026-12-30", "completed"), ci("2026-12-29", "completed")],
    });
    const failingProvider: AIProvider = {
      name: "groq",
      async generateResponse() {
        throw new Error("429 rate limit");
      },
    };
    const result = await interpretWeeklyReviewWithAI(review, failingProvider);
    assert.equal(result.aiSource, "deterministic-fallback");
    assert.ok(result.summaryText.includes("2 of 7"));
  });
});
