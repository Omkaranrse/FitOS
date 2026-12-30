import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";

const statusSchema = z.enum(["active", "completed", "dismissed", "expired"]);

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  const { searchParams } = new URL(request.url);
  const rawStatus = searchParams.get("status");
  const parsedStatus = rawStatus ? statusSchema.safeParse(rawStatus) : null;
  if (parsedStatus && !parsedStatus.success) {
    return NextResponse.json({ error: "Invalid status filter." }, { status: 400 });
  }

  try {
    const insights = await prisma.healthInsight.findMany({
      where: {
        userId,
        ...(parsedStatus?.data ? { status: parsedStatus.data } : {}),
      },
      orderBy: [{ dateKey: "desc" }, { generatedAt: "desc" }],
      take: 30,
    });
    return NextResponse.json({ insights });
  } catch {
    return NextResponse.json({ error: "Failed to load insights." }, { status: 500 });
  }
}
