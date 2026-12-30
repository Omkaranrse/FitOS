import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;
  const { id } = await context.params;

  try {
    const existing = await prisma.healthInsight.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Insight not found." }, { status: 404 });
    }
    assertRecordOwner(existing.userId, userId);

    const updated = await prisma.healthInsight.update({
      where: { id },
      data: {
        status: "completed",
        completedAt: new Date(),
      },
    });
    return NextResponse.json({ insight: updated });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to complete insight." }, { status: 500 });
  }
}
