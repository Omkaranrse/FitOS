import { createAIProvider } from "../ai/provider";
import type { AIProvider } from "../ai/types";
import { sanitizeNarrativeText } from "./insight-safety";
import type { AIInsightExplanation, DailyIntelligenceSummary } from "./types";

function buildDeterministicFallback(
  summary: DailyIntelligenceSummary,
  reason?: string
): AIInsightExplanation {
  const highlights = summary.topInsights.slice(0, 3).map((insight) => ({
    insightId: insight.id,
    explanation: insight.factualSummary,
    actionTip: insight.recommendedAction ?? "Continue logging to keep insights accurate.",
  }));

  const overviewParts: string[] = [];
  if (summary.nutrition.available && summary.nutrition.calorieTarget !== null) {
    overviewParts.push(
      `Today you have logged ${summary.nutrition.caloriesConsumed} kcal of your ${summary.nutrition.calorieTarget} kcal target and ${summary.nutrition.proteinGrams} g of protein.`
    );
  } else {
    overviewParts.push("No meals are logged for today yet.");
  }

  if (summary.hydration.available && summary.hydration.targetMl !== null) {
    overviewParts.push(
      `Hydration stands at ${summary.hydration.waterMlToday} ml / ${summary.hydration.targetMl} ml.`
    );
  }

  if (summary.dataGaps.length > 0) {
    overviewParts.push("Some tracking sections have no entries today and are not assumed to be zero.");
  }

  return {
    overview: overviewParts.join(" "),
    highlights,
    source: "deterministic-fallback",
    fallbackReason: reason,
    generatedAt: new Date().toISOString(),
  };
}

function buildInterpreterPrompt(summary: DailyIntelligenceSummary): string {
  const compactPayload = {
    dateKey: summary.dateKey,
    dataAvailability: summary.dataAvailability,
    nutrition: {
      available: summary.nutrition.available,
      caloriesConsumed: summary.nutrition.caloriesConsumed,
      calorieTarget: summary.nutrition.calorieTarget,
      proteinGrams: summary.nutrition.proteinGrams,
      proteinTarget: summary.nutrition.proteinTarget,
      proteinRemainingGrams: summary.nutrition.proteinRemainingGrams,
      mealsLogged: summary.nutrition.mealsLogged,
    },
    hydration: {
      available: summary.hydration.available,
      waterMlToday: summary.hydration.waterMlToday,
      targetMl: summary.hydration.targetMl,
      completionPct: summary.hydration.completionPct,
    },
    activity: {
      workoutsLast7Days: summary.activity.workoutsLast7Days,
      minutesLast7Days: summary.activity.minutesLast7Days,
      stepsAvailable: false,
    },
    sleep: {
      available: summary.sleep.available,
      avgDurationLast7Days: summary.sleep.avgDurationLast7Days,
      targetHours: summary.sleep.targetHours,
    },
    topInsights: summary.topInsights.slice(0, 3).map((i) => ({
      id: i.id,
      title: i.title,
      factualSummary: i.factualSummary,
      recommendedAction: i.recommendedAction,
    })),
    dataGaps: summary.dataGaps.slice(0, 4),
  };

  return [
    "You are FitOS Health Intelligence Interpreter.",
    "Explain the deterministic health findings below concisely, calmly, and accurately.",
    "",
    "Strict rules:",
    "- NEVER change, round differently, or invent any number.",
    "- NEVER infer unlogged meals or sleep as zero.",
    "- NEVER diagnose medical conditions, prescribe medication, or shame the user.",
    "- Distinguish observations from suggestions.",
    "- Return STRICT JSON ONLY (no markdown fences) with schema:",
    '  {"overview":"1-2 sentences","highlights":[{"insightId":"id","explanation":"1 concise sentence","actionTip":"1 practical step"}]}',
    "",
    `FINDINGS_JSON:\n${JSON.stringify(compactPayload)}`,
  ].join("\n");
}

function parseAIJson(raw: string): {
  overview?: string;
  highlights?: Array<{ insightId?: string; explanation?: string; actionTip?: string }>;
} | null {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

/**
 * Layer B: Uses the existing Groq AIProvider to interpret deterministic findings.
 * Falls back cleanly to deterministic explanations on rate limit, timeout, or misconfiguration.
 */
export async function interpretDailyInsightsWithAI(
  summary: DailyIntelligenceSummary,
  providerOverride?: AIProvider
): Promise<AIInsightExplanation> {
  const fallback = buildDeterministicFallback(summary);

  let provider: AIProvider;
  try {
    provider = providerOverride ?? createAIProvider();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "AI provider unavailable.";
    return buildDeterministicFallback(summary, msg);
  }

  try {
    const response = await provider.generateResponse({
      systemPrompt: buildInterpreterPrompt(summary),
      messages: [
        {
          role: "user",
          content: "Summarize today's findings and provide encouraging, practical next steps.",
        },
      ],
      timeoutMs: 15_000,
    });

    const parsed = parseAIJson(response.content);
    if (!parsed || !parsed.overview) {
      return {
        ...fallback,
        overview: sanitizeNarrativeText(response.content.slice(0, 420), fallback.overview),
        source: "groq",
        model: response.model,
        generatedAt: new Date().toISOString(),
      };
    }

    const allowedIds = new Set(summary.topInsights.slice(0, 3).map((i) => i.id));
    const safeHighlights = summary.topInsights.slice(0, 3).map((insight) => {
      const match = parsed.highlights?.find(
        (h) => h.insightId && allowedIds.has(h.insightId) && h.insightId === insight.id
      );
      return {
        insightId: insight.id,
        explanation: sanitizeNarrativeText(match?.explanation ?? "", insight.factualSummary),
        actionTip: sanitizeNarrativeText(
          match?.actionTip ?? "",
          insight.recommendedAction ?? "Continue logging to keep guidance accurate."
        ),
      };
    });

    return {
      overview: sanitizeNarrativeText(parsed.overview, fallback.overview),
      highlights: safeHighlights,
      source: "groq",
      model: response.model,
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    const reason =
      err instanceof Error ? err.message : "Unable to reach Groq AI provider.";
    return buildDeterministicFallback(summary, reason);
  }
}
