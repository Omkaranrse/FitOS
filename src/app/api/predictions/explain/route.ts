import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { loadUserPredictionsBundle } from "@/lib/predictions/prediction-engine";
import { interpretPredictionsWithAI } from "@/lib/predictions/prediction-interpreter";

export async function POST() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  const rl = checkRateLimit(`predictions-explain:${userId}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Prediction explanation limit reached. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const bundle = await loadUserPredictionsBundle(userId);
    const interpretation = await interpretPredictionsWithAI({
      weight: bundle.weight,
      nutrition: bundle.nutrition,
      hydration: bundle.hydration,
      habits: bundle.habits,
    });
    return NextResponse.json({ interpretation });
  } catch {
    return NextResponse.json(
      { error: "Unable to explain predictions right now." },
      { status: 500 }
    );
  }
}
