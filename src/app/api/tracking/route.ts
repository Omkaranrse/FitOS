import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";

const trackingPostSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("weight"),
    localDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    weightKg: z.number().min(30).max(250),
    bodyFatPct: z.number().min(4).max(60).optional(),
    muscleMassKg: z.number().min(10).max(120).optional(),
  }),
  z.object({
    kind: z.literal("hydration"),
    localDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    amountMl: z.number().int().min(10).max(3000),
    label: z.string().min(1).max(60),
  }),
  z.object({
    kind: z.literal("workout"),
    localDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    title: z.string().min(2).max(80),
    type: z.enum(["strength", "cardio", "mobility", "walking", "recovery"]),
    durationMin: z.number().int().min(1).max(600),
    caloriesBurned: z.number().int().min(0).max(4000),
    intensity: z.enum(["low", "moderate", "high"]),
  }),
  z.object({
    kind: z.literal("sleep"),
    localDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    durationHours: z.number().min(1).max(16),
    score: z.number().int().min(0).max(100),
    deepMin: z.number().int().min(0).max(600),
    remMin: z.number().int().min(0).max(600),
    lightMin: z.number().int().min(0).max(800),
    awakeMin: z.number().int().min(0).max(400),
    bedtime: z.string(),
    wakeTime: z.string(),
  }),
]);

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  try {
    const [weights, hydrations, workouts, sleeps] = await Promise.all([
      prisma.weightLog.findMany({ where: { userId }, orderBy: { localDateKey: "asc" }, take: 365 }),
      prisma.hydrationLog.findMany({ where: { userId }, orderBy: { loggedAt: "desc" }, take: 100 }),
      prisma.workoutLog.findMany({ where: { userId }, orderBy: { loggedAt: "desc" }, take: 100 }),
      prisma.sleepLog.findMany({ where: { userId }, orderBy: { localDateKey: "asc" }, take: 90 }),
    ]);

    return NextResponse.json({ weights, hydrations, workouts, sleeps });
  } catch {
    return NextResponse.json({ error: "Failed to load tracking logs." }, { status: 500 });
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

  const parsed = trackingPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  const data = parsed.data;

  try {
    if (data.kind === "weight") {
      const record = await prisma.weightLog.upsert({
        where: { userId_localDateKey: { userId, localDateKey: data.localDateKey } },
        update: {
          weightKg: data.weightKg,
          bodyFatPct: data.bodyFatPct ?? null,
          muscleMassKg: data.muscleMassKg ?? null,
        },
        create: {
          userId,
          localDateKey: data.localDateKey,
          weightKg: data.weightKg,
          bodyFatPct: data.bodyFatPct ?? null,
          muscleMassKg: data.muscleMassKg ?? null,
        },
      });
      return NextResponse.json({ record }, { status: 201 });
    }

    if (data.kind === "hydration") {
      const record = await prisma.hydrationLog.create({
        data: {
          userId,
          localDateKey: data.localDateKey,
          amountMl: data.amountMl,
          label: data.label,
        },
      });
      return NextResponse.json({ record }, { status: 201 });
    }

    if (data.kind === "workout") {
      const record = await prisma.workoutLog.create({
        data: {
          userId,
          localDateKey: data.localDateKey,
          title: data.title,
          type: data.type,
          durationMin: data.durationMin,
          caloriesBurned: data.caloriesBurned,
          intensity: data.intensity,
        },
      });
      return NextResponse.json({ record }, { status: 201 });
    }

    const record = await prisma.sleepLog.upsert({
      where: { userId_localDateKey: { userId, localDateKey: data.localDateKey } },
      update: {
        durationHours: data.durationHours,
        score: data.score,
        deepMin: data.deepMin,
        remMin: data.remMin,
        lightMin: data.lightMin,
        awakeMin: data.awakeMin,
        bedtime: data.bedtime,
        wakeTime: data.wakeTime,
      },
      create: {
        userId,
        localDateKey: data.localDateKey,
        durationHours: data.durationHours,
        score: data.score,
        deepMin: data.deepMin,
        remMin: data.remMin,
        lightMin: data.lightMin,
        awakeMin: data.awakeMin,
        bedtime: data.bedtime,
        wakeTime: data.wakeTime,
      },
    });
    return NextResponse.json({ record }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to save tracking entry." }, { status: 500 });
  }
}
