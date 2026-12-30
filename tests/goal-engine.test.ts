import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateBmi,
  calculateDailySteps,
  calculateEstimatedBmr,
  calculateEstimatedTdee,
  calculateHydrationMl,
  calculatePersonalizedTargets,
  calculateSleepTargetHours,
  classifyBmi,
} from "../src/lib/goal-engine";

describe("Goal Engine — deterministic health calculations", () => {
  it("calculates BMI and classifies categories accurately", () => {
    assert.equal(calculateBmi(70, 175), 22.9);
    assert.equal(classifyBmi(17.9), "underweight");
    assert.equal(classifyBmi(22.9), "normal");
    assert.equal(classifyBmi(27.4), "overweight");
    assert.equal(classifyBmi(31.2), "obese");
  });

  it("calculates Mifflin-St Jeor BMR for female, male, and unspecified options", () => {
    // 10*70 + 6.25*175 - 5*30 = 700 + 1093.75 - 150 = 1643.75
    assert.equal(calculateEstimatedBmr(70, 175, 30, "male"), 1649);
    assert.equal(calculateEstimatedBmr(70, 175, 30, "female"), 1483);
    assert.equal(calculateEstimatedBmr(70, 175, 30, "prefer_not_to_say"), 1566);
  });

  it("computes TDEE using lifestyle multipliers", () => {
    assert.equal(calculateEstimatedTdee(1600, "sedentary"), 1920);
    assert.equal(calculateEstimatedTdee(1600, "moderately_active"), 2480);
    assert.equal(calculateEstimatedTdee(1600, "very_active"), 2760);
  });

  it("caps aggressive weight-loss timelines safely and emits a safety note", () => {
    const result = calculatePersonalizedTargets({
      age: 28,
      heightCm: 170,
      weightKg: 75,
      targetWeightKg: 60, // 15 kg drop in 4 weeks would be unsafe
      biologicalSex: "female",
      primaryGoal: "weight_loss",
      activityLevel: "lightly_active",
      workoutFrequencyPerWeek: 3,
      targetTimelineWeeks: 4,
    });

    assert.ok(result.targetCalories >= 1200, "calories must respect safe female floor");
    assert.ok(
      result.estimatedTdee - result.targetCalories <= 525,
      "deficit must remain capped near 500 kcal/day"
    );
    assert.ok(result.safetyNotes.length > 0, "should explain safety cap");
  });

  it("enforces minimum calorie floor for small sedentary profiles", () => {
    const result = calculatePersonalizedTargets({
      age: 40,
      heightCm: 152,
      weightKg: 48,
      targetWeightKg: 44,
      biologicalSex: "female",
      primaryGoal: "weight_loss",
      activityLevel: "sedentary",
      workoutFrequencyPerWeek: 0,
    });

    assert.equal(result.targetCalories, 1200);
    assert.ok(result.safetyNotes.some((n) => n.includes("minimum floor")));
  });

  it("documents approximation when biological sex is prefer_not_to_say", () => {
    const result = calculatePersonalizedTargets({
      age: 25,
      heightCm: 172,
      weightKg: 68,
      targetWeightKg: 68,
      biologicalSex: "prefer_not_to_say",
      primaryGoal: "weight_maintenance",
      activityLevel: "moderately_active",
      workoutFrequencyPerWeek: 3,
    });

    assert.equal(result.weeklyRateKg, 0);
    assert.ok(
      result.assumptions.some((a) => a.toLowerCase().includes("midpoint")),
      "should disclose midpoint assumption"
    );
  });

  it("calculates reasonable hydration, step, and sleep targets", () => {
    assert.equal(calculateHydrationMl(70, 4), 2750);
    assert.equal(calculateHydrationMl(40, 0), 1800); // floor
    assert.equal(calculateHydrationMl(130, 7), 4500); // ceiling

    assert.equal(calculateDailySteps("sedentary", "weight_loss"), 7500);
    assert.equal(calculateDailySteps("moderately_active", "general_fitness"), 10000);

    assert.equal(calculateSleepTargetHours("07:00", "23:00"), 8);
    assert.equal(calculateSleepTargetHours("06:30", "23:00"), 7.5);
    assert.equal(calculateSleepTargetHours("05:00", "01:00"), 7); // clamped min 7h
  });

  it("supports muscle gain surplus and positive estimated timeline", () => {
    const result = calculatePersonalizedTargets({
      age: 24,
      heightCm: 180,
      weightKg: 70,
      targetWeightKg: 76,
      biologicalSex: "male",
      primaryGoal: "muscle_gain",
      activityLevel: "moderately_active",
      workoutFrequencyPerWeek: 4,
    });

    assert.ok(result.targetCalories > result.estimatedTdee);
    assert.ok(result.weeklyRateKg > 0);
    assert.ok((result.estimatedWeeksToGoal ?? 0) > 0);
    assert.ok(result.proteinGrams >= 130);
    assert.ok(result.carbsGrams > 0);
    assert.ok(result.fatGrams >= 45);
  });
});
