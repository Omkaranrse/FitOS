import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";
import { COACH_MAX_TITLE_LENGTH } from "@/lib/ai/safety/health-safety";

const renameSchema = z.object({
  title: z.string().trim().min(1).max(COACH_MAX_TITLE_LENGTH),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const { id } = await context.params;

  try {
    const conversation = await prisma.aIConversation.findUnique({
      where: { id },
      include: {
        messages: { orderBy: { createdAt: "asc" }, take: 100 },
      },
    });
    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }
    assertRecordOwner(conversation.userId, authResult.session.userId);
    return NextResponse.json({ conversation });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load conversation." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = renameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid title." }, { status: 400 });
  }

  try {
    const existing = await prisma.aIConversation.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }
    assertRecordOwner(existing.userId, authResult.session.userId);

    const updated = await prisma.aIConversation.update({
      where: { id },
      data: { title: parsed.data.title },
    });
    return NextResponse.json({ conversation: updated });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to rename conversation." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const { id } = await context.params;

  try {
    const existing = await prisma.aIConversation.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }
    assertRecordOwner(existing.userId, authResult.session.userId);

    await prisma.aIConversation.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete conversation." }, { status: 500 });
  }
}
