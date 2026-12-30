import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { loadUserPredictionsBundle } from "@/lib/predictions/prediction-engine";
import { PREDICTION_DISCLAIMER } from "@/lib/predictions/prediction-safety";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const bundle = await loadUserPredictionsBundle(authResult.session.userId);
    return NextResponse.json({
      hydration: bundle.hydration,
      disclaimer: PREDICTION_DISCLAIMER,
    });
  } catch {
    return NextResponse.json({ error: "Failed to load hydration trends." }, { status: 500 });
  }
}
