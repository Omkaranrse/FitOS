import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";

const feedbackSchema = z.object({
  feedbackType: z.enum([
    "helpful",
    "not_relevant",
    "completed",
    "not_interested",
    "try_later",
  ]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;
  const { id: recommendationKey } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid feedback type." }, { status: 400 });
  }

  try {
    const row = await prisma.recommendationFeedback.upsert({
      where: {
        userId_recommendationKey: { userId, recommendationKey },
      },
      create: {
        userId,
        recommendationKey,
        feedbackType: parsed.data.feedbackType,
      },
      update: {
        feedbackType: parsed.data.feedbackType,
      },
    });
    return NextResponse.json({ feedback: row }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to save feedback." }, { status: 500 });
  }
}
