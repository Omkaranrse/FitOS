import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { getLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { computeUserDailySummary } from "@/lib/intelligence/health-intelligence-engine";
import { interpretDailyInsightsWithAI } from "@/lib/intelligence/ai-insight-interpreter";
import { INTELLIGENCE_DISCLAIMER } from "@/lib/intelligence/insight-safety";
import type { AIInsightExplanation } from "@/lib/intelligence/types";

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const postDailySchema = z.object({
  dateKey: dateKeySchema.optional(),
  forceRefresh: z.boolean().optional(),
});

function buildExpiresAt(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 2, 0, 0, 0));
}

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  const { searchParams } = new URL(request.url);
  const rawDate = searchParams.get("dateKey");
  const parsedDate = rawDate ? dateKeySchema.safeParse(rawDate) : null;
  if (parsedDate && !parsedDate.success) {
    return NextResponse.json({ error: "Invalid dateKey format." }, { status: 400 });
  }
  const dateKey = parsedDate?.data ?? getLocalDateKey();

  try {
    const [summary, cachedBriefing] = await Promise.all([
      computeUserDailySummary(userId, dateKey),
      prisma.healthBriefing.findUnique({
        where: { userId_dateKey: { userId, dateKey } },
      }),
    ]);

    const cachedData = cachedBriefing?.structuredData as
      | { aiExplanation?: AIInsightExplanation }
      | null
      | undefined;

    const aiExplanation: AIInsightExplanation | null =
      cachedData?.aiExplanation ?? null;

    return NextResponse.json({
      summary,
      aiExplanation,
      cached: Boolean(cachedBriefing),
      disclaimer: INTELLIGENCE_DISCLAIMER,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load daily health intelligence." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  let body: unknown = {};
  try {
    const text = await request.text();
    if (text) body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = postDailySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const dateKey = parsed.data.dateKey ?? getLocalDateKey();

  const rl = checkRateLimit(`intel-briefing:${userId}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Briefing refresh limit reached. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const summary = await computeUserDailySummary(userId, dateKey);

    if (!parsed.data.forceRefresh) {
      const existing = await prisma.healthBriefing.findUnique({
        where: { userId_dateKey: { userId, dateKey } },
      });
      const existingAgeMs = existing
        ? Date.now() - existing.updatedAt.getTime()
        : Infinity;
      const existingData = existing?.structuredData as
        | { aiExplanation?: AIInsightExplanation }
        | undefined;
      if (existing && existingAgeMs < 30 * 60 * 1000 && existingData?.aiExplanation) {
        return NextResponse.json({
          summary,
          aiExplanation: existingData.aiExplanation,
          cached: true,
          disclaimer: INTELLIGENCE_DISCLAIMER,
        });
      }
    }

    const aiExplanation = await interpretDailyInsightsWithAI(summary);
    const expiresAt = buildExpiresAt(dateKey);

    await prisma.$transaction([
      prisma.healthBriefing.upsert({
        where: { userId_dateKey: { userId, dateKey } },
        create: {
          userId,
          dateKey,
          summary: aiExplanation.overview,
          structuredData: {
            summary,
            aiExplanation,
          } as unknown as Prisma.InputJsonValue,
          aiSource: aiExplanation.source,
          aiModel: aiExplanation.model ?? null,
        },
        update: {
          summary: aiExplanation.overview,
          structuredData: {
            summary,
            aiExplanation,
          } as unknown as Prisma.InputJsonValue,
          aiSource: aiExplanation.source,
          aiModel: aiExplanation.model ?? null,
          generatedAt: new Date(),
        },
      }),
      ...summary.topInsights.slice(0, 6).map((insight) =>
        prisma.healthInsight.upsert({
          where: { userId_candidateKey: { userId, candidateKey: insight.id } },
          create: {
            userId,
            candidateKey: insight.id,
            dateKey,
            category: insight.category,
            title: insight.title,
            summary: insight.factualSummary,
            priority: insight.priority,
            evidenceJson: insight.evidence as unknown as Prisma.InputJsonValue,
            recommendedAction: insight.recommendedAction ?? null,
            destination: insight.destination,
            status: "active",
            expiresAt,
          },
          update: {
            title: insight.title,
            summary: insight.factualSummary,
            priority: insight.priority,
            evidenceJson: insight.evidence as unknown as Prisma.InputJsonValue,
            recommendedAction: insight.recommendedAction ?? null,
            destination: insight.destination,
            expiresAt,
            generatedAt: new Date(),
          },
        })
      ),
    ]);

    return NextResponse.json({
      summary,
      aiExplanation,
      cached: false,
      disclaimer: INTELLIGENCE_DISCLAIMER,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate daily health briefing." },
      { status: 500 }
    );
  }
}
