import { createAIProvider } from "../ai/provider";
import type { AIProvider } from "../ai/types";
import { sanitizeNarrativeText } from "../intelligence/insight-safety";
import type {
  HabitForecast,
  HydrationTrendForecast,
  NutritionTrendForecast,
  PredictionInterpretation,
  WeightForecast,
} from "./types";

function buildDeterministicInterpretation(params: {
  weight: WeightForecast;
  nutrition: NutritionTrendForecast;
  hydration: HydrationTrendForecast;
  habits: HabitForecast;
  reason?: string;
}): PredictionInterpretation {
  const { weight, nutrition, hydration, habits, reason } = params;
  const keyFindings: string[] = [];

  if (weight.available && weight.horizonSummary["30d"]) {
    const h = weight.horizonSummary["30d"];
    keyFindings.push(
      `Weight trend (${weight.meta.confidence} confidence): 30-day estimated range ${h.lowKg}–${h.highKg} kg based on ${weight.meta.observationCount} logs.`
    );
  } else {
    keyFindings.push(
      `Weight forecast unavailable: ${weight.meta.confidenceReason}`
    );
  }

  if (nutrition.available) keyFindings.push(nutrition.patternSummary);
  if (hydration.available) keyFindings.push(hydration.patternSummary);
  if (habits.available) keyFindings.push(habits.summaryText);

  return {
    overview: keyFindings[0] ?? "Continue logging to unlock personalized trend forecasts.",
    keyFindings,
    opportunities: [
      "Focus on consistent meal and weigh-in logging to improve forecast confidence.",
      "Use the What-If Simulator to explore gentle, sustainable adjustments before changing goals.",
    ],
    cautions: [
      "Forecasts assume recent patterns continue and are never guaranteed outcomes.",
      "Short-term weight swings reflect water and digestion, not fat loss alone.",
    ],
    source: "deterministic-fallback",
    fallbackReason: reason,
    generatedAt: new Date().toISOString(),
  };
}

export async function interpretPredictionsWithAI(
  params: {
    weight: WeightForecast;
    nutrition: NutritionTrendForecast;
    hydration: HydrationTrendForecast;
    habits: HabitForecast;
  },
  providerOverride?: AIProvider
): Promise<PredictionInterpretation> {
  const fallback = buildDeterministicInterpretation(params);

  let provider: AIProvider;
  try {
    provider = providerOverride ?? createAIProvider();
  } catch (err) {
    return buildDeterministicInterpretation({
      ...params,
      reason: err instanceof Error ? err.message : "AI provider unavailable.",
    });
  }

  try {
    const compact = {
      weight: {
        available: params.weight.available,
        confidence: params.weight.meta.confidence,
        observations: params.weight.meta.observationCount,
        slopeKgPerWeek: params.weight.slopeKgPerWeek,
        horizon30d: params.weight.horizonSummary["30d"],
      },
      nutrition: {
        available: params.nutrition.available,
        avgDailyCalories: params.nutrition.avgDailyCalories,
        avgDailyProteinGrams: params.nutrition.avgDailyProteinGrams,
        loggingConsistencyPct: params.nutrition.loggingConsistencyPct,
      },
      hydration: {
        available: params.hydration.available,
        avgDailyWaterMl: params.hydration.avgDailyWaterMl,
        trendDeltaMl: params.hydration.trendDeltaMl,
      },
      habits: {
        available: params.habits.available,
        avgAdherencePct: params.habits.avgAdherencePct,
      },
    };

    const res = await provider.generateResponse({
      systemPrompt: [
        "You are FitOS Predictive Health Interpreter.",
        "Explain the deterministic forecasts below calmly, clearly, and conservatively.",
        "Strict rules:",
        "- NEVER invent or alter any number, range, or confidence label.",
        "- NEVER promise future weight or fat loss.",
        "- NEVER diagnose medical conditions or recommend extreme dieting.",
        "- Return STRICT JSON ONLY (no markdown fences):",
        '  {"overview":"1-2 sentences","keyFindings":["..."],"opportunities":["..."],"cautions":["..."]}',
        "",
        `FORECAST_JSON:\n${JSON.stringify(compact)}`,
      ].join("\n"),
      messages: [
        { role: "user", content: "Explain what my trends suggest and how reliable they are." },
      ],
      timeoutMs: 15_000,
    });

    const cleaned = res.content
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "");

    const parsed = JSON.parse(cleaned) as Partial<PredictionInterpretation>;
    return {
      overview: sanitizeNarrativeText(parsed.overview ?? "", fallback.overview),
      keyFindings: Array.isArray(parsed.keyFindings) && parsed.keyFindings.length > 0
        ? parsed.keyFindings.slice(0, 4).map((s) => sanitizeNarrativeText(String(s), ""))
            .filter(Boolean)
        : fallback.keyFindings,
      opportunities: Array.isArray(parsed.opportunities) && parsed.opportunities.length > 0
        ? parsed.opportunities.slice(0, 3).map((s) => sanitizeNarrativeText(String(s), ""))
            .filter(Boolean)
        : fallback.opportunities,
      cautions: Array.isArray(parsed.cautions) && parsed.cautions.length > 0
        ? parsed.cautions.slice(0, 3).map((s) => sanitizeNarrativeText(String(s), ""))
            .filter(Boolean)
        : fallback.cautions,
      source: "groq",
      model: res.model,
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    return buildDeterministicInterpretation({
      ...params,
      reason: err instanceof Error ? err.message : "Unable to reach Groq provider.",
    });
  }
}
