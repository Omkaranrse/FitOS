import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { loadUnifiedPersonalization } from "@/lib/personalization/context-aggregator";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { context, dailyPlan } = await loadUnifiedPersonalization(authResult.session.userId);
    return NextResponse.json({
      recommendations: context.recommendations,
      mealSuggestions: dailyPlan.nutrition.suggestions,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load recommendations." },
      { status: 500 }
    );
  }
}
