import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";

const patchInsightSchema = z.object({
  status: z.enum(["active", "completed", "dismissed"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = patchInsightSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  try {
    const existing = await prisma.healthInsight.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Insight not found." }, { status: 404 });
    }
    assertRecordOwner(existing.userId, userId);

    const updated = await prisma.healthInsight.update({
      where: { id },
      data: {
        status: parsed.data.status,
        completedAt: parsed.data.status === "completed" ? new Date() : null,
      },
    });
    return NextResponse.json({ insight: updated });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update insight." }, { status: 500 });
  }
}
