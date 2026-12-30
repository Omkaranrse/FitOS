import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { loadUnifiedPersonalization } from "@/lib/personalization/context-aggregator";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { context } = await loadUnifiedPersonalization(authResult.session.userId);
    return NextResponse.json({ context });
  } catch {
    return NextResponse.json(
      { error: "Failed to load unified personalization profile." },
      { status: 500 }
    );
  }
}
