import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { getAIProviderConfigStatus } from "@/lib/ai/provider";
import { COACH_MAX_TITLE_LENGTH } from "@/lib/ai/safety/health-safety";

const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(COACH_MAX_TITLE_LENGTH).optional(),
});

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const conversations = await prisma.aIConversation.findMany({
      where: { userId: authResult.session.userId },
      orderBy: { updatedAt: "desc" },
      take: 50,
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { messages: true } },
      },
    });
    return NextResponse.json({
      conversations,
      aiStatus: getAIProviderConfigStatus(),
    });
  } catch {
    return NextResponse.json({ error: "Failed to load conversations." }, { status: 500 });
  }
}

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

  const parsed = createConversationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  try {
    const conversation = await prisma.aIConversation.create({
      data: {
        userId: authResult.session.userId,
        title: parsed.data.title ?? "New conversation",
      },
    });
    return NextResponse.json({ conversation }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create conversation." }, { status: 500 });
  }
}
