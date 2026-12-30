import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";
import { createAIProvider } from "@/lib/ai/provider";
import { AIProviderConfigError, type AIChatMessageInput } from "@/lib/ai/types";
import { buildUserHealthContext } from "@/lib/ai/context/health-context-builder";
import { buildCoachSystemPrompt } from "@/lib/ai/prompts/coach-system-prompt";
import {
  COACH_MAX_MESSAGE_LENGTH,
  deriveConversationTitle,
  sanitizeUserMessage,
} from "@/lib/ai/safety/health-safety";

const postMessageSchema = z.object({
  content: z.string().trim().min(1, "Enter a message.").max(COACH_MAX_MESSAGE_LENGTH),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;
  const { id } = await context.params;

  const rl = checkRateLimit(`coach:${userId}`, 25, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many messages. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = postMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid message." }, { status: 400 });
  }

  const cleanContent = sanitizeUserMessage(parsed.data.content);
  if (!cleanContent) {
    return NextResponse.json({ error: "Message cannot be empty." }, { status: 400 });
  }

  try {
    const conversation = await prisma.aIConversation.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: "asc" }, take: 24 } },
    });
    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }
    assertRecordOwner(conversation.userId, userId);

    // Check AI provider configuration BEFORE writing any message so failed setups stay clean
    const provider = createAIProvider();

    // Retrieve real, PII-minimized PostgreSQL health context strictly for this user
    const healthContext = await buildUserHealthContext(userId, parsed.data.dateKey);
    const systemPrompt = buildCoachSystemPrompt(healthContext);

    const historyMessages: AIChatMessageInput[] = [
      ...conversation.messages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      { role: "user", content: cleanContent },
    ];

    const aiResponse = await provider.generateResponse({
      systemPrompt,
      messages: historyMessages,
      timeoutMs: 20_000,
    });

    const isFirstMessage = conversation.messages.length === 0;

    const [userMsg, assistantMsg] = await prisma.$transaction([
      prisma.aIMessage.create({
        data: {
          conversationId: conversation.id,
          role: "user",
          content: cleanContent,
        },
      }),
      prisma.aIMessage.create({
        data: {
          conversationId: conversation.id,
          role: "assistant",
          content: aiResponse.content,
          metadataJson: {
            provider: aiResponse.provider,
            model: aiResponse.model,
            usage: aiResponse.usage ?? null,
            availableSections: healthContext.availableSections,
          } as unknown as Prisma.InputJsonValue,
        },
      }),
      prisma.aIConversation.update({
        where: { id: conversation.id },
        data: {
          updatedAt: new Date(),
          ...(isFirstMessage && conversation.title === "New conversation"
            ? { title: deriveConversationTitle(cleanContent) }
            : {}),
        },
      }),
    ]);

    return NextResponse.json(
      {
        userMessage: userMsg,
        assistantMessage: assistantMsg,
        usage: aiResponse.usage ?? null,
        availableSections: healthContext.availableSections,
        missingSections: healthContext.missingSections,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    if (err instanceof AIProviderConfigError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to generate a response right now. Please try again." },
      { status: 500 }
    );
  }
}
