import { safeCompletionPct } from "./insight-safety";
import type {
  HealthInsightCandidate,
  HydrationDailyAnalysis,
  IntelligenceHydrationInput,
  IntelligenceProfileInput,
} from "./types";

export function analyzeDailyHydration(params: {
  dateKey: string;
  hydrations: IntelligenceHydrationInput[];
  profile: IntelligenceProfileInput | null;
  windowStartKey: string;
}): HydrationDailyAnalysis {
  const { dateKey, hydrations, profile, windowStartKey } = params;
  const targetMl = profile?.waterMl ?? null;

  const todaysEntries = hydrations.filter((h) => h.localDateKey === dateKey);
  const waterMlToday = todaysEntries.reduce((sum, h) => sum + h.amountMl, 0);

  const byDay = new Map<string, number>();
  for (const h of hydrations) {
    if (h.localDateKey >= windowStartKey && h.localDateKey <= dateKey) {
      byDay.set(h.localDateKey, (byDay.get(h.localDateKey) ?? 0) + h.amountMl);
    }
  }

  const daysLoggedLast7 = byDay.size;
  const daysMetTargetLast7 =
    targetMl !== null
      ? Array.from(byDay.values()).filter((ml) => ml >= targetMl).length
      : 0;

  const completionPct = safeCompletionPct(waterMlToday, targetMl);
  const remainingMl =
    targetMl !== null ? Math.max(0, Math.round(targetMl - waterMlToday)) : null;

  const insights: HealthInsightCandidate[] = [];

  if (todaysEntries.length === 0) {
    insights.push({
      id: `hydration-gap-${dateKey}`,
      category: "hydration",
      title: "Hydration not logged today",
      factualSummary:
        "No water intake entries are recorded for today yet. Missing logs do not indicate dehydration.",
      targetValue: targetMl ?? undefined,
      unit: "ml",
      priority: "medium",
      evidence: [`0 water entries on ${dateKey}`, `${daysLoggedLast7} of 7 days logged`],
      recommendedAction: "Record your water intake to track daily progress toward your goal.",
      destination: "/water",
    });

    return {
      available: false,
      waterMlToday: 0,
      targetMl,
      completionPct: targetMl ? 0 : null,
      entriesToday: 0,
      remainingMl: targetMl,
      daysLoggedLast7,
      daysMetTargetLast7,
      insights,
    };
  }

  if (targetMl !== null && completionPct !== null && remainingMl !== null) {
    if (completionPct < 60) {
      insights.push({
        id: `hydration-low-${dateKey}`,
        category: "hydration",
        title: "Hydration progress behind daily target",
        factualSummary: `You have logged ${waterMlToday} ml of water toward your ${targetMl} ml target (${completionPct}%), with ${remainingMl} ml remaining.`,
        actualValue: waterMlToday,
        targetValue: targetMl,
        unit: "ml",
        priority: "medium",
        evidence: [`${todaysEntries.length} water entries logged today`],
        recommendedAction: "Space out a glass or bottle of water over the next few hours.",
        destination: "/water",
      });
    } else if (completionPct >= 90) {
      insights.push({
        id: `hydration-win-${dateKey}`,
        category: "hydration",
        title: "Strong hydration progress",
        factualSummary: `You have logged ${waterMlToday} ml against your ${targetMl} ml daily target (${completionPct}%).`,
        actualValue: waterMlToday,
        targetValue: targetMl,
        unit: "ml",
        priority: "low",
        evidence: [
          `${todaysEntries.length} water entries logged today`,
          `${daysMetTargetLast7} day${daysMetTargetLast7 === 1 ? "" : "s"} met target in the last 7 days`,
        ],
        recommendedAction: "Keep up your steady hydration rhythm.",
        destination: "/water",
      });
    }
  }

  return {
    available: true,
    waterMlToday,
    targetMl,
    completionPct,
    entriesToday: todaysEntries.length,
    remainingMl,
    daysLoggedLast7,
    daysMetTargetLast7,
    insights,
  };
}
