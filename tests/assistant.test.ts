import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isAllowedActionType } from "../src/lib/assistant/assistant-safety";
import { validateActionPayload } from "../src/lib/assistant/action-validator";
import { detectProactiveTriggers } from "../src/lib/assistant/proactive-trigger-engine";
import { buildNotificationsFromTriggers } from "../src/lib/assistant/notification-engine";
import { generateDailyIntelligenceSummary } from "../src/lib/intelligence/insight-generator";
import type { PersonalizedHealthContext } from "../src/lib/personalization/types";

function makeContext(overrides: Partial<PersonalizedHealthContext> = {}): PersonalizedHealthContext {
  const intelligence = generateDailyIntelligenceSummary({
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
        calories: 700,
        protein: 40,
        carbs: 80,
        fat: 20,
        fiber: 8,
      },
    ],
    hydrations: [],
    weights: [],
    workouts: [],
    sleeps: [],
  });

  return {
    dateKey: "2026-12-30",
    profile: null,
    goals: [],
    preferences: {
      coachingTone: "calm",
      behavioralPersonalizationEnabled: true,
      preferredWorkoutTypes: [],
      preferredCuisines: [],
      foodDislikes: [],
      budgetPreference: null,
      routineNotes: null,
      items: [],
    },
    intelligence,
    weightTrend: { available: false, confidence: "insufficient_data", slopeKgPerWeek: null },
    activeHabits: [
      {
        habitId: "11111111-1111-4111-8111-111111111111",
        title: "Evening walk",
        category: "activity",
        scheduledDaysLast7: 7,
        completedDaysLast7: 4,
        notRecordedDaysLast7: 1,
        skippedDaysLast7: 0,
        missedDaysLast7: 2,
        adherencePct: 57,
        currentStreak: 4,
        bestStreak: 4,
        todayStatus: "not_recorded",
        isScheduledToday: true,
        adaptiveHint: "steady",
        adaptiveMessage: "Keep going.",
      },
    ],
    recommendations: [],
    generatedAt: "2026-12-30T08:00:00.000Z",
    ...overrides,
  };
}

describe("Autonomous Assistant — safety & action validation", () => {
  it("allows only safe whitelisted action types and rejects destructive actions", () => {
    assert.equal(isAllowedActionType("log_water"), true);
    assert.equal(isAllowedActionType("create_habit"), true);
    assert.equal(isAllowedActionType("complete_habit_checkin"), true);
    assert.equal(isAllowedActionType("dismiss_recommendation"), true);
    assert.equal(isAllowedActionType("delete_history"), false);
    assert.equal(isAllowedActionType("update_profile_targets"), false);
  });

  it("validates hydration action payloads and rejects extreme quantities", () => {
    const ok = validateActionPayload("log_water", {
      amountMl: 250,
      label: "Glass",
      dateKey: "2026-12-30",
    });
    assert.equal(ok.ok, true);

    const bad = validateActionPayload("log_water", {
      amountMl: 99999,
      label: "Unsafe",
      dateKey: "2026-12-30",
    });
    assert.equal(bad.ok, false);
  });
});

describe("Autonomous Assistant — proactive triggers & notifications", () => {
  it("detects protein gap, hydration action proposal, streak protection, and missing sleep", () => {
    const triggers = detectProactiveTriggers(makeContext());
    assert.ok(triggers.some((t) => t.category === "nutrition"));
    assert.ok(triggers.some((t) => t.category === "hydration" && t.proposedAction?.actionType === "log_water"));
    assert.ok(triggers.some((t) => t.category === "habits" && t.proposedAction?.actionType === "complete_habit_checkin"));
    assert.ok(triggers.some((t) => t.category === "recovery"));
  });

  it("builds deduplicated notifications from triggers and fallback briefing when empty", () => {
    const triggers = detectProactiveTriggers(makeContext());
    const notifs = buildNotificationsFromTriggers("2026-12-30", triggers);
    assert.equal(notifs.length, triggers.length);
    assert.ok(notifs.some((n) => n.type === "action_approval"));

    const emptyNotifs = buildNotificationsFromTriggers("2026-12-30", []);
    assert.equal(emptyNotifs.length, 1);
    assert.equal(emptyNotifs[0].type, "daily_briefing");
  });
});
