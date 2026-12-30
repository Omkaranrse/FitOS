import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import { loadUserPredictionsBundle } from "@/lib/predictions/prediction-engine";
import { simulateWhatIfScenario } from "@/lib/predictions/scenario-simulator";

const scenarioSchema = z.object({
  proteinTargetDaysPerWeek: z.number().min(0).max(7).default(5),
  dailyCalorieDeltaKcal: z.number().min(-500).max(500).default(0),
  extraWorkoutsPerWeek: z.number().min(0).max(4).default(1),
  hydrationTargetDaysPerWeek: z.number().min(0).max(7).default(5),
  habitAdherenceBoostPct: z.number().min(-20).max(40).default(10),
});

export async function POST(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  let body: unknown = {};
  try {
    const text = await request.text();
    if (text) body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = scenarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid scenario inputs." }, { status: 400 });
  }

  try {
    const bundle = await loadUserPredictionsBundle(authResult.session.userId);
    const result = simulateWhatIfScenario({
      input: parsed.data,
      baselineCalories: bundle.nutrition.avgDailyCalories,
      baselineProteinHitRatePct: bundle.nutrition.proteinHitRatePct,
      baselineWorkoutsPerWeek: bundle.workoutsLast7Days,
      baselineHydrationHitRatePct: bundle.hydration.targetHitRatePct,
      baselineHabitAdherencePct: bundle.habits.avgAdherencePct,
    });
    return NextResponse.json({ scenario: result });
  } catch {
    return NextResponse.json({ error: "Failed to run scenario simulation." }, { status: 500 });
  }
}
