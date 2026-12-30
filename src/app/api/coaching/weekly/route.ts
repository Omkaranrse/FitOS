import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { getLocalDateKey, shiftLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { buildWeeklyCoachingReview } from "@/lib/coaching/weekly-coaching-review";
import { interpretWeeklyReviewWithAI } from "@/lib/coaching/coaching-interpreter";
import { mapPrismaCheckIn, mapPrismaGoal, mapPrismaHabit } from "@/lib/coaching/mappers";
import { dateKeySchema } from "@/lib/coaching/schemas";

const postSchema = z.object({
  weekEndKey: dateKeySchema.optional(),
});

async function loadReview(userId: string, weekEndKey: string) {
  const sinceKey = shiftLocalDateKey(weekEndKey, -90);
  const [goalRows, habitRows, checkInRows] = await Promise.all([
    prisma.userGoal.findMany({ where: { userId } }),
    prisma.userHabit.findMany({ where: { userId } }),
    prisma.habitCheckIn.findMany({
      where: { userId, dateKey: { gte: sinceKey, lte: weekEndKey } },
    }),
  ]);
  return buildWeeklyCoachingReview({
    weekEndKey,
    goals: goalRows.map(mapPrismaGoal),
    habits: habitRows.map(mapPrismaHabit),
    checkIns: checkInRows.map(mapPrismaCheckIn),
  });
}

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  const { searchParams } = new URL(request.url);
  const rawDate = searchParams.get("weekEndKey") ?? searchParams.get("dateKey");
  const parsedDate = rawDate ? dateKeySchema.safeParse(rawDate) : null;
  if (parsedDate && !parsedDate.success) {
    return NextResponse.json({ error: "Invalid weekEndKey." }, { status: 400 });
  }
  const weekEndKey = parsedDate?.data ?? getLocalDateKey();

  try {
    const review = await loadReview(userId, weekEndKey);
    return NextResponse.json({ review });
  } catch {
    return NextResponse.json(
      { error: "Unable to load weekly coaching review." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  const rl = checkRateLimit(`coaching-weekly:${userId}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Weekly coaching summary limit reached. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: unknown = {};
  try {
    const text = await request.text();
    if (text) body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
  const weekEndKey = parsed.data.weekEndKey ?? getLocalDateKey();

  try {
    const baseReview = await loadReview(userId, weekEndKey);
    const review = await interpretWeeklyReviewWithAI(baseReview);
    return NextResponse.json({ review });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate weekly coaching summary." },
      { status: 500 }
    );
  }
}
