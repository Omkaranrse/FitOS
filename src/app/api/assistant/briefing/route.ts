import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import { getLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { syncAssistantForUser } from "@/lib/assistant/assistant-engine";

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  const { searchParams } = new URL(request.url);
  const rawDate = searchParams.get("dateKey");
  const parsedDate = rawDate ? dateKeySchema.safeParse(rawDate) : null;
  if (parsedDate && !parsedDate.success) {
    return NextResponse.json({ error: "Invalid dateKey." }, { status: 400 });
  }
  const dateKey = parsedDate?.data ?? getLocalDateKey();

  try {
    const briefing = await syncAssistantForUser(authResult.session.userId, dateKey);
    return NextResponse.json({ briefing });
  } catch {
    return NextResponse.json(
      { error: "Unable to load assistant briefing." },
      { status: 500 }
    );
  }
}
