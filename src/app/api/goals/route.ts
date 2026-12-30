import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { getLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import { mapPrismaGoal } from "@/lib/coaching/mappers";
import { createGoalSchema } from "@/lib/coaching/schemas";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  try {
    const [rows, profile] = await Promise.all([
      prisma.userGoal.findMany({
        where: { userId },
        orderBy: [{ status: "asc" }, { priority: "desc" }, { createdAt: "desc" }],
      }),
      prisma.userHealthProfile.findUnique({ where: { userId } }),
    ]);

    return NextResponse.json({
      goals: rows.map(mapPrismaGoal),
      profileTargets: profile
        ? {
            calories: profile.targetCalories,
            proteinGrams: profile.proteinGrams,
            waterMl: profile.waterMl,
            dailySteps: profile.dailySteps,
            sleepHours: profile.sleepHours,
            targetWeightKg: profile.targetWeightKg,
          }
        : null,
    });
  } catch {
    return NextResponse.json({ error: "Failed to load goals." }, { status: 500 });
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

  const parsed = createGoalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid goal fields.", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const d = parsed.data;
    const row = await prisma.userGoal.create({
      data: {
        userId,
        title: d.title,
        description: d.description ?? "",
        category: d.category,
        targetValue: d.targetValue ?? null,
        unit: d.unit ?? null,
        frequency: d.frequency,
        startDateKey: d.startDateKey ?? getLocalDateKey(),
        targetDateKey: d.targetDateKey ?? null,
        currentValue: d.currentValue ?? null,
        priority: d.priority,
        linkedMetric: d.linkedMetric ?? null,
        status: "active",
      },
    });
    return NextResponse.json({ goal: mapPrismaGoal(row) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create goal." }, { status: 500 });
  }
}
