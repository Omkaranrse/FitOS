import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { loadUnifiedPersonalization } from "@/lib/personalization/context-aggregator";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { context, dailyPlan } = await loadUnifiedPersonalization(authResult.session.userId);
    const avail = context.intelligence.dataAvailability;
    const availableSections = Object.entries(avail)
      .filter(([, ok]) => ok)
      .map(([k]) => k);
    const missingSections = Object.entries(avail)
      .filter(([, ok]) => !ok)
      .map(([k]) => k);

    return NextResponse.json({
      dateKey: context.dateKey,
      coachingTone: context.preferences.coachingTone,
      availableSections,
      missingSections,
      activeGoalsCount: context.goals.filter((g) => g.status === "active").length,
      activeHabitsCount: context.activeHabits.length,
      priorities: dailyPlan.priorities.map((p) => p.title),
      recommendations: context.recommendations.map((r) => r.title),
      weightTrendConfidence: context.weightTrend.confidence,
    });
  } catch {
    return NextResponse.json({ error: "Failed to load coach context." }, { status: 500 });
  }
}
