import type { HealthInsightCandidate, InsightPriority } from "./types";

const PRIORITY_RANK: Record<InsightPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

const CATEGORY_TIEBREAK: Record<HealthInsightCandidate["category"], number> = {
  nutrition: 6,
  hydration: 5,
  activity: 4,
  sleep: 3,
  weight: 2,
  consistency: 1,
};

export function prioritizeInsights(
  candidates: HealthInsightCandidate[],
  limit = 6
): HealthInsightCandidate[] {
  const seen = new Set<string>();
  const unique = candidates.filter((c) => {
    if (seen.has(c.id)) return false;
    seen.add(c.id);
    return true;
  });

  return unique
    .sort((a, b) => {
      const pDiff = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
      if (pDiff !== 0) return pDiff;
      return CATEGORY_TIEBREAK[b.category] - CATEGORY_TIEBREAK[a.category];
    })
    .slice(0, limit);
}

/**
 * Selects up to 3 high-value actionable suggestions, avoiding duplicate destinations
 * when alternatives exist so the user gets diverse focus areas.
 */
export function selectNextBestActions(
  candidates: HealthInsightCandidate[],
  maxActions = 3
): HealthInsightCandidate[] {
  const actionable = prioritizeInsights(
    candidates.filter((c) => Boolean(c.recommendedAction) && !c.id.includes("-win-")),
    12
  );
  const picked: HealthInsightCandidate[] = [];
  const usedDestinations = new Set<string>();

  for (const item of actionable) {
    if (picked.length >= maxActions) break;
    if (!usedDestinations.has(item.destination)) {
      picked.push(item);
      usedDestinations.add(item.destination);
    }
  }

  for (const item of actionable) {
    if (picked.length >= maxActions) break;
    if (!picked.some((p) => p.id === item.id)) {
      picked.push(item);
    }
  }

  return picked;
}
