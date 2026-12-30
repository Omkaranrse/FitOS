import { createAIProvider } from "../ai/provider";
import type { AIProvider } from "../ai/types";
import { sanitizeNarrativeText } from "../intelligence/insight-safety";
import type { WeeklyCoachingReview } from "./types";

/**
 * Reuses the existing Groq AIProvider to rewrite the deterministic weekly coaching
 * review into warm, supportive language. Falls back cleanly on any failure/429.
 */
export async function interpretWeeklyReviewWithAI(
  review: WeeklyCoachingReview,
  providerOverride?: AIProvider
): Promise<WeeklyCoachingReview> {
  let provider: AIProvider;
  try {
    provider = providerOverride ?? createAIProvider();
  } catch {
    return review;
  }

  try {
    const response = await provider.generateResponse({
      systemPrompt: [
        "You are FitOS Behavioral Coach.",
        "Rewrite the deterministic weekly habit review below in 2 concise, encouraging, non-judgmental sentences.",
        "Strict rules:",
        "- NEVER alter or invent any number or percentage.",
        "- NEVER diagnose, shame, or automatically change targets.",
        "- Distinguish unrecorded days from missed days.",
        "- Return plain text only (no markdown headings).",
        "",
        `REVIEW_JSON:\n${JSON.stringify({
          weekStartKey: review.weekStartKey,
          weekEndKey: review.weekEndKey,
          overallAdherencePct: review.overallAdherencePct,
          adherenceDeltaPct: review.adherenceDeltaPct,
          totalCompletedCheckIns: review.totalCompletedCheckIns,
          totalScheduledDays: review.totalScheduledDays,
          mostConsistentHabit: review.mostConsistentHabit,
          habitNeedingAttention: review.habitNeedingAttention,
        })}`,
      ].join("\n"),
      messages: [
        { role: "user", content: "Summarize my weekly habit consistency clearly and kindly." },
      ],
      timeoutMs: 15_000,
    });

    return {
      ...review,
      summaryText: sanitizeNarrativeText(response.content.slice(0, 480), review.summaryText),
      aiSource: "groq",
      aiModel: response.model,
    };
  } catch {
    return review;
  }
}
