import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import { getLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { computeUserWeeklyReport } from "@/lib/intelligence/health-intelligence-engine";
import { INTELLIGENCE_DISCLAIMER } from "@/lib/intelligence/insight-safety";

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  const { searchParams } = new URL(request.url);
  const rawDate = searchParams.get("weekEndKey") ?? searchParams.get("dateKey");
  const parsedDate = rawDate ? dateKeySchema.safeParse(rawDate) : null;
  if (parsedDate && !parsedDate.success) {
    return NextResponse.json({ error: "Invalid weekEndKey format." }, { status: 400 });
  }
  const weekEndKey = parsedDate?.data ?? getLocalDateKey();

  try {
    const report = await computeUserWeeklyReport(userId, weekEndKey);
    return NextResponse.json({
      report,
      disclaimer: INTELLIGENCE_DISCLAIMER,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate weekly health report." },
      { status: 500 }
    );
  }
}
