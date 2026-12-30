import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";

const kindSchema = z.enum(["weight", "hydration", "workout", "sleep"]);

const patchTrackingSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("weight"),
    weightKg: z.number().min(30).max(250),
    bodyFatPct: z.number().min(4).max(60).optional(),
    muscleMassKg: z.number().min(10).max(120).optional(),
  }),
  z.object({
    kind: z.literal("hydration"),
    amountMl: z.number().int().min(10).max(3000),
    label: z.string().min(1).max(60),
  }),
  z.object({
    kind: z.literal("workout"),
    title: z.string().min(2).max(80),
    type: z.enum(["strength", "cardio", "mobility", "walking", "recovery"]),
    durationMin: z.number().int().min(1).max(600),
    caloriesBurned: z.number().int().min(0).max(4000),
    intensity: z.enum(["low", "moderate", "high"]),
  }),
  z.object({
    kind: z.literal("sleep"),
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

  const parsed = patchTrackingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  const data = parsed.data;
  try {
    if (data.kind === "weight") {
      const existing = await prisma.weightLog.findUnique({ where: { id } });
      if (!existing) return NextResponse.json({ error: "Record not found." }, { status: 404 });
      assertRecordOwner(existing.userId, authResult.session.userId);
      const record = await prisma.weightLog.update({
        where: { id },
        data: {
          weightKg: data.weightKg,
          bodyFatPct: data.bodyFatPct ?? null,
          muscleMassKg: data.muscleMassKg ?? null,
        },
      });
      return NextResponse.json({ record });
    }

    if (data.kind === "hydration") {
      const existing = await prisma.hydrationLog.findUnique({ where: { id } });
      if (!existing) return NextResponse.json({ error: "Record not found." }, { status: 404 });
      assertRecordOwner(existing.userId, authResult.session.userId);
      const record = await prisma.hydrationLog.update({
        where: { id },
        data: { amountMl: data.amountMl, label: data.label },
      });
      return NextResponse.json({ record });
    }

    if (data.kind === "workout") {
      const existing = await prisma.workoutLog.findUnique({ where: { id } });
      if (!existing) return NextResponse.json({ error: "Record not found." }, { status: 404 });
      assertRecordOwner(existing.userId, authResult.session.userId);
      const record = await prisma.workoutLog.update({
        where: { id },
        data: {
          title: data.title,
          type: data.type,
          durationMin: data.durationMin,
          caloriesBurned: data.caloriesBurned,
          intensity: data.intensity,
        },
      });
      return NextResponse.json({ record });
    }

    const existing = await prisma.sleepLog.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Record not found." }, { status: 404 });
    assertRecordOwner(existing.userId, authResult.session.userId);
    const record = await prisma.sleepLog.update({
      where: { id },
      data: {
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
    return NextResponse.json({ record });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update tracking record." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const kindRes = kindSchema.safeParse(searchParams.get("kind"));

  if (!kindRes.success) {
    return NextResponse.json(
      { error: "Query parameter 'kind' must be weight, hydration, workout, or sleep." },
      { status: 400 }
    );
  }

  const kind = kindRes.data;
  try {
    if (kind === "weight") {
      const existing = await prisma.weightLog.findUnique({ where: { id } });
      if (!existing) return NextResponse.json({ error: "Record not found." }, { status: 404 });
      assertRecordOwner(existing.userId, authResult.session.userId);
      await prisma.weightLog.delete({ where: { id } });
    } else if (kind === "hydration") {
      const existing = await prisma.hydrationLog.findUnique({ where: { id } });
      if (!existing) return NextResponse.json({ error: "Record not found." }, { status: 404 });
      assertRecordOwner(existing.userId, authResult.session.userId);
      await prisma.hydrationLog.delete({ where: { id } });
    } else if (kind === "workout") {
      const existing = await prisma.workoutLog.findUnique({ where: { id } });
      if (!existing) return NextResponse.json({ error: "Record not found." }, { status: 404 });
      assertRecordOwner(existing.userId, authResult.session.userId);
      await prisma.workoutLog.delete({ where: { id } });
    } else {
      const existing = await prisma.sleepLog.findUnique({ where: { id } });
      if (!existing) return NextResponse.json({ error: "Record not found." }, { status: 404 });
      assertRecordOwner(existing.userId, authResult.session.userId);
      await prisma.sleepLog.delete({ where: { id } });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete tracking record." }, { status: 500 });
  }
}
