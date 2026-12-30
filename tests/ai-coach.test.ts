import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { OpenAIProvider } from "../src/lib/ai/providers/openai-provider";
import { getAIProviderConfigStatus } from "../src/lib/ai/provider";
import { AIProviderConfigError } from "../src/lib/ai/types";
import { buildCoachSystemPrompt } from "../src/lib/ai/prompts/coach-system-prompt";
import {
  deriveConversationTitle,
  sanitizeUserMessage,
} from "../src/lib/ai/safety/health-safety";

describe("AI Coach provider configuration & safety", () => {
  it("rejects missing API key or missing model name safely", () => {
    assert.throws(
      () => new OpenAIProvider("", "model-x"),
      (err) => err instanceof AIProviderConfigError && err.code === "NOT_CONFIGURED"
    );
    assert.throws(
      () => new OpenAIProvider("sk-test", ""),
      (err) => err instanceof AIProviderConfigError && err.code === "INVALID_CONFIG"
    );
  });

  it("reports unconfigured status honestly when env vars are absent", () => {
    const prevProvider = process.env.AI_PROVIDER;
    const prevKey = process.env.GROQ_API_KEY;
    const prevModel = process.env.GROQ_MODEL;
    process.env.AI_PROVIDER = "groq";
    delete process.env.GROQ_API_KEY;
    delete process.env.GROQ_MODEL;

    const status = getAIProviderConfigStatus();
    assert.equal(status.configured, false);
    assert.ok(status.reason);

    if (prevProvider) process.env.AI_PROVIDER = prevProvider;
    else delete process.env.AI_PROVIDER;
    if (prevKey) process.env.GROQ_API_KEY = prevKey;
    if (prevModel) process.env.GROQ_MODEL = prevModel;
  });

  it("sanitizes control characters and derives clean conversation titles", () => {
    assert.equal(sanitizeUserMessage("  hello\u0000world  "), "helloworld");
    assert.equal(deriveConversationTitle("How am I doing today?"), "How am I doing today?");
    assert.ok(deriveConversationTitle("a".repeat(80)).endsWith("..."));
  });

  it("includes exact health context JSON and medical safety rules in system prompt", () => {
    const prompt = buildCoachSystemPrompt({
      dateKey: "2026-12-30",
      generatedAt: "2026-12-30T08:00:00Z",
      profile: { primaryGoal: "fat_loss_muscle_retention", foodPreference: "vegetarian" },
      targets: {
        calories: 2100,
        proteinGrams: 130,
        carbsGrams: 240,
        fatGrams: 65,
        waterMl: 2800,
        dailySteps: 10000,
        sleepHours: 8,
      },
      nutrition: {
        mealsLoggedToday: 2,
        caloriesToday: 1200,
        proteinToday: 62,
        carbsToday: 130,
        fatToday: 42,
        fiberToday: 18,
        recentMealNames: ["Paneer Bhurji"],
        weeklyAvgCalories: 1950,
      },
      hydration: null,
      body: null,
      activity: null,
      sleep: null,
      mealPlan: null,
      availableSections: ["profile", "targets", "nutrition"],
      missingSections: ["hydration", "body", "activity", "sleep", "mealPlan"],
    });

    assert.ok(prompt.includes('"proteinToday":62'));
    assert.ok(prompt.includes("Never diagnose medical conditions"));
    assert.ok(prompt.includes("missingSections"));
  });
});
