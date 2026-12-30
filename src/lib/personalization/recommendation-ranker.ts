import type { HealthInsightCandidate } from "../intelligence/types";
import type { FeedbackType, RankedRecommendation } from "./types";

const PRIORITY_BASE: Record<HealthInsightCandidate["priority"], number> = {
  high: 80,
  medium: 55,
  low: 30,
};

/**
 * Deterministically ranks recommendations using evidence priority + user feedback.
 * - Suppresses `completed` and `not_interested` items.
 * - Downweights `not_relevant` and `try_later`.
 * - Slightly boosts `helpful` categories.
 * - Caps output to max 3 high-signal items to prevent overwhelm.
 */
export function rankRecommendations(params: {
  candidates: HealthInsightCandidate[];
  feedbackByKey: Record<string, FeedbackType>;
  limit?: number;
}): RankedRecommendation[] {
  const { candidates, feedbackByKey, limit = 3 } = params;
  const seen = new Set<string>();
  const scored: RankedRecommendation[] = [];

  for (const c of candidates) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);

    const feedback = feedbackByKey[c.id];
    if (feedback === "completed" || feedback === "not_interested") continue;

    let score = PRIORITY_BASE[c.priority];
    if (feedback === "helpful") score += 10;
    else if (feedback === "not_relevant") score -= 25;
    else if (feedback === "try_later") score -= 15;

    if (c.evidence.length > 0) score += 5;

    scored.push({
      key: c.id,
      category: c.category,
      title: c.title,
      reason: c.factualSummary,
      evidence: c.evidence,
      destination: c.destination,
      score,
      priority: c.priority,
      recommendedAction: c.recommendedAction,
    });
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
