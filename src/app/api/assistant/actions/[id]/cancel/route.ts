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
  const { id } = await context.params;

  try {
    const existing = await prisma.assistantActionProposal.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Action proposal not found." }, { status: 404 });
    }
    assertRecordOwner(existing.userId, authResult.session.userId);

    if (existing.status === "executed") {
      return NextResponse.json(
        { error: "Already executed actions cannot be cancelled." },
        { status: 409 }
      );
    }

    const updated = await prisma.assistantActionProposal.update({
      where: { id },
      data: { status: "cancelled" },
    });
    return NextResponse.json({ ok: true, status: updated.status });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to cancel action." }, { status: 500 });
  }
}
