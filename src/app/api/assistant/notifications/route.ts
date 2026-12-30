import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { syncAssistantForUser } from "@/lib/assistant/assistant-engine";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  try {
    const rows = await prisma.appNotification.findMany({
      where: { userId, isDismissed: false },
      orderBy: [{ isRead: "asc" }, { createdAt: "desc" }],
      take: 40,
    });
    return NextResponse.json({
      notifications: rows.map((n) => ({
        id: n.id,
        notificationKey: n.notificationKey,
        type: n.type,
        title: n.title,
        body: n.body,
        priority: n.priority,
        destination: n.destination,
        isRead: n.isRead,
        isDismissed: n.isDismissed,
        expiresAt: n.expiresAt ? n.expiresAt.toISOString() : null,
        createdAt: n.createdAt.toISOString(),
      })),
    });
  } catch {
    return NextResponse.json({ error: "Failed to load notifications." }, { status: 500 });
  }
}

export async function POST() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const briefing = await syncAssistantForUser(authResult.session.userId);
    return NextResponse.json({ briefing });
  } catch {
    return NextResponse.json({ error: "Failed to refresh notifications." }, { status: 500 });
  }
}
