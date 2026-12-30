import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";

const prefsSchema = z.object({
  favoriteFoodIds: z.array(z.string()).max(200).optional(),
  recentSearches: z.array(z.string()).max(20).optional(),
  preferredCuisines: z.array(z.string()).max(20).optional(),
});

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const prefs = await prisma.foodPreference.findUnique({
      where: { userId: authResult.session.userId },
    });
    return NextResponse.json({
      preferences: prefs ?? {
        favoriteFoodIds: [],
        recentSearches: [],
        preferredCuisines: [],
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to load preferences." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = prefsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  try {
    const saved = await prisma.foodPreference.upsert({
      where: { userId: authResult.session.userId },
      update: {
        ...(parsed.data.favoriteFoodIds ? { favoriteFoodIds: parsed.data.favoriteFoodIds } : {}),
        ...(parsed.data.recentSearches ? { recentSearches: parsed.data.recentSearches } : {}),
        ...(parsed.data.preferredCuisines ? { preferredCuisines: parsed.data.preferredCuisines } : {}),
      },
      create: {
        userId: authResult.session.userId,
        favoriteFoodIds: parsed.data.favoriteFoodIds ?? [],
        recentSearches: parsed.data.recentSearches ?? [],
        preferredCuisines: parsed.data.preferredCuisines ?? [],
      },
    });
    return NextResponse.json({ preferences: saved });
  } catch {
    return NextResponse.json({ error: "Failed to save preferences." }, { status: 500 });
  }
}
