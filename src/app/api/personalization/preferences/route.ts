import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { isAllowedPreferenceKey } from "@/lib/personalization/personalization-safety";
import { resolveEffectivePreferences } from "@/lib/personalization/preference-engine";

const upsertPreferenceSchema = z.object({
  key: z.string().trim().min(1).max(60),
  value: z.unknown(),
  enabled: z.boolean().optional(),
});

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  try {
    const rows = await prisma.userPersonalizationPreference.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });
    const items = rows.map((r) => ({
      id: r.id,
      key: r.key,
      value: r.valueJson,
      source: r.source,
      confidence: r.confidence,
      isExplicit: r.isExplicit,
      enabled: r.enabled,
      updatedAt: r.updatedAt.toISOString(),
    }));
    const effective = resolveEffectivePreferences({ items });
    return NextResponse.json({ preferences: effective });
  } catch {
    return NextResponse.json(
      { error: "Failed to load personalization preferences." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = upsertPreferenceSchema.safeParse(body);
  if (!parsed.success || !isAllowedPreferenceKey(parsed.data.key)) {
    return NextResponse.json({ error: "Unsupported preference key or payload." }, { status: 400 });
  }

  try {
    const row = await prisma.userPersonalizationPreference.upsert({
      where: { userId_key: { userId, key: parsed.data.key } },
      create: {
        userId,
        key: parsed.data.key,
        valueJson: parsed.data.value as Prisma.InputJsonValue,
        source: "user",
        confidence: 1,
        isExplicit: true,
        enabled: parsed.data.enabled ?? true,
      },
      update: {
        valueJson: parsed.data.value as Prisma.InputJsonValue,
        source: "user",
        confidence: 1,
        isExplicit: true,
        enabled: parsed.data.enabled ?? true,
      },
    });
    return NextResponse.json({
      preference: {
        id: row.id,
        key: row.key,
        value: row.valueJson,
        source: row.source,
        confidence: row.confidence,
        isExplicit: row.isExplicit,
        enabled: row.enabled,
        updatedAt: row.updatedAt.toISOString(),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to save preference." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");
  const mode = searchParams.get("mode");

  try {
    if (mode === "inferred") {
      // Clears only optional inferred memories; never touches health profile or tracking logs
      const deleted = await prisma.userPersonalizationPreference.deleteMany({
        where: { userId, isExplicit: false },
      });
      return NextResponse.json({ deletedCount: deleted.count });
    }
    if (!key) {
      return NextResponse.json({ error: "Missing key parameter." }, { status: 400 });
    }
    await prisma.userPersonalizationPreference.deleteMany({
      where: { userId, key },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to remove preference." },
      { status: 500 }
    );
  }
}
