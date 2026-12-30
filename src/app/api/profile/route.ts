import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { onboardingSchema } from "@/features/profile/schemas";
import { buildUserHealthProfile } from "@/features/profile/profile-repository";
import type { Prisma } from "@prisma/client";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const profile = await prisma.userHealthProfile.findUnique({
      where: { userId: authResult.session.userId },
    });
    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json({ error: "Failed to load profile." }, { status: 500 });
  }
}

async function upsertProfile(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  // Always recalculate targets server-side using the deterministic goal engine
  const built = buildUserHealthProfile(parsed.data);
  const t = built.calculatedTargets;

  try {
    const saved = await prisma.userHealthProfile.upsert({
      where: { userId: authResult.session.userId },
      update: {
        onboardingCompleted: true,
        displayName: built.personal.name,
        age: built.personal.age,
        biologicalSex: built.personal.biologicalSex,
        heightCm: built.measurements.heightCm,
        weightKg: built.measurements.weightKg,
        targetWeightKg: built.measurements.targetWeightKg,
        primaryGoal: built.goals.primaryGoal,
        targetTimelineWeeks: built.goals.targetTimelineWeeks ?? null,
        activityLevel: built.lifestyle.activityLevel,
        occupation: built.lifestyle.occupation,
        workoutFrequencyPerWeek: built.lifestyle.workoutFrequencyPerWeek,
        workoutExperience: built.lifestyle.workoutExperience,
        wakeUpTime: built.lifestyle.wakeUpTime,
        sleepTime: built.lifestyle.sleepTime,
        workSchedule: built.lifestyle.workSchedule,
        workoutTiming: built.lifestyle.workoutTiming,
        foodPreference: built.dietary.foodPreference,
        eggsPreference: built.dietary.eggsPreference,
        allergies: built.dietary.allergies,
        dietaryRestrictions: built.dietary.dietaryRestrictions,
        dislikedFoods: built.dietary.dislikedFoods,
        cuisinePreferences: built.dietary.cuisinePreferences,
        foodBudget: built.dietary.foodBudget,
        healthConditions: built.health.conditions,
        healthNotes: built.health.notes,
        bmi: t.bmi,
        bmiCategory: t.bmiCategory,
        estimatedBmr: t.estimatedBmr,
        estimatedTdee: t.estimatedTdee,
        targetCalories: t.targetCalories,
        proteinGrams: t.proteinGrams,
        carbsGrams: t.carbsGrams,
        fatGrams: t.fatGrams,
        waterMl: t.waterMl,
        dailySteps: t.dailySteps,
        sleepHours: t.sleepHours,
        formulaVersion: t.formulaVersion,
        calculatedTargetsJson: t as unknown as Prisma.InputJsonValue,
      },
      create: {
        userId: authResult.session.userId,
        onboardingCompleted: true,
        displayName: built.personal.name,
        age: built.personal.age,
        biologicalSex: built.personal.biologicalSex,
        heightCm: built.measurements.heightCm,
        weightKg: built.measurements.weightKg,
        targetWeightKg: built.measurements.targetWeightKg,
        primaryGoal: built.goals.primaryGoal,
        targetTimelineWeeks: built.goals.targetTimelineWeeks ?? null,
        activityLevel: built.lifestyle.activityLevel,
        occupation: built.lifestyle.occupation,
        workoutFrequencyPerWeek: built.lifestyle.workoutFrequencyPerWeek,
        workoutExperience: built.lifestyle.workoutExperience,
        wakeUpTime: built.lifestyle.wakeUpTime,
        sleepTime: built.lifestyle.sleepTime,
        workSchedule: built.lifestyle.workSchedule,
        workoutTiming: built.lifestyle.workoutTiming,
        foodPreference: built.dietary.foodPreference,
        eggsPreference: built.dietary.eggsPreference,
        allergies: built.dietary.allergies,
        dietaryRestrictions: built.dietary.dietaryRestrictions,
        dislikedFoods: built.dietary.dislikedFoods,
        cuisinePreferences: built.dietary.cuisinePreferences,
        foodBudget: built.dietary.foodBudget,
        healthConditions: built.health.conditions,
        healthNotes: built.health.notes,
        bmi: t.bmi,
        bmiCategory: t.bmiCategory,
        estimatedBmr: t.estimatedBmr,
        estimatedTdee: t.estimatedTdee,
        targetCalories: t.targetCalories,
        proteinGrams: t.proteinGrams,
        carbsGrams: t.carbsGrams,
        fatGrams: t.fatGrams,
        waterMl: t.waterMl,
        dailySteps: t.dailySteps,
        sleepHours: t.sleepHours,
        formulaVersion: t.formulaVersion,
        calculatedTargetsJson: t as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ profile: saved }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Failed to save profile." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return upsertProfile(request);
}

export async function PATCH(request: Request) {
  return upsertProfile(request);
}
