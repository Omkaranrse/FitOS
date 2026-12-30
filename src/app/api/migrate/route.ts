import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import {
  migrationPayloadSchema,
  type MigrationReport,
} from "@/features/migration/migration-schemas";
import { calculatePersonalizedTargets } from "@/lib/goal-engine";

export async function POST(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const userId = authResult.session.userId;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid migration payload JSON." }, { status: 400 });
  }

  const parsed = migrationPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Migration payload failed validation.", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const payload = parsed.data;

  try {
    // Idempotency guard: if this migrationKey already completed for this user, return prior report
    const existingMigration = await prisma.dataMigrationRecord.findUnique({
      where: {
        userId_migrationKey: { userId, migrationKey: payload.migrationKey },
      },
    });

    if (existingMigration?.status === "completed") {
      return NextResponse.json({
        alreadyMigrated: true,
        report: existingMigration.reportJson,
      });
    }

    const report: MigrationReport = {
      migrationKey: payload.migrationKey,
      status: "completed",
      profilesImported: 0,
      customFoodsImported: 0,
      mealEntriesImported: 0,
      weightRecordsImported: 0,
      hydrationRecordsImported: 0,
      activityRecordsImported: 0,
      sleepRecordsImported: 0,
      skippedRecords: 0,
      failedRecords: 0,
      notes: [],
    };

    await prisma.$transaction(async (tx) => {
      // 1. Health profile (recalculate targets deterministically on server)
      if (payload.profile) {
        const p = payload.profile;
        const t = calculatePersonalizedTargets({
          age: p.personal.age,
          heightCm: p.measurements.heightCm,
          weightKg: p.measurements.weightKg,
          targetWeightKg: p.measurements.targetWeightKg,
          biologicalSex: p.personal.biologicalSex,
          primaryGoal: p.goals.primaryGoal,
          activityLevel: p.lifestyle.activityLevel,
          workoutFrequencyPerWeek: p.lifestyle.workoutFrequencyPerWeek,
          targetTimelineWeeks: p.goals.targetTimelineWeeks,
          wakeUpTime: p.lifestyle.wakeUpTime,
          sleepTime: p.lifestyle.sleepTime,
        });

        await tx.userHealthProfile.upsert({
          where: { userId },
          update: {
            displayName: p.personal.name,
            age: p.personal.age,
            biologicalSex: p.personal.biologicalSex,
            heightCm: p.measurements.heightCm,
            weightKg: p.measurements.weightKg,
            targetWeightKg: p.measurements.targetWeightKg,
            primaryGoal: p.goals.primaryGoal,
            targetTimelineWeeks: p.goals.targetTimelineWeeks ?? null,
            activityLevel: p.lifestyle.activityLevel,
            occupation: p.lifestyle.occupation,
            workoutFrequencyPerWeek: p.lifestyle.workoutFrequencyPerWeek,
            workoutExperience: p.lifestyle.workoutExperience,
            wakeUpTime: p.lifestyle.wakeUpTime,
            sleepTime: p.lifestyle.sleepTime,
            workSchedule: p.lifestyle.workSchedule,
            workoutTiming: p.lifestyle.workoutTiming,
            foodPreference: p.dietary.foodPreference,
            eggsPreference: p.dietary.eggsPreference,
            allergies: p.dietary.allergies,
            dietaryRestrictions: p.dietary.dietaryRestrictions,
            dislikedFoods: p.dietary.dislikedFoods,
            cuisinePreferences: p.dietary.cuisinePreferences,
            foodBudget: p.dietary.foodBudget,
            healthConditions: p.health.conditions,
            healthNotes: p.health.notes,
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
            userId,
            onboardingCompleted: true,
            displayName: p.personal.name,
            age: p.personal.age,
            biologicalSex: p.personal.biologicalSex,
            heightCm: p.measurements.heightCm,
            weightKg: p.measurements.weightKg,
            targetWeightKg: p.measurements.targetWeightKg,
            primaryGoal: p.goals.primaryGoal,
            targetTimelineWeeks: p.goals.targetTimelineWeeks ?? null,
            activityLevel: p.lifestyle.activityLevel,
            occupation: p.lifestyle.occupation,
            workoutFrequencyPerWeek: p.lifestyle.workoutFrequencyPerWeek,
            workoutExperience: p.lifestyle.workoutExperience,
            wakeUpTime: p.lifestyle.wakeUpTime,
            sleepTime: p.lifestyle.sleepTime,
            workSchedule: p.lifestyle.workSchedule,
            workoutTiming: p.lifestyle.workoutTiming,
            foodPreference: p.dietary.foodPreference,
            eggsPreference: p.dietary.eggsPreference,
            allergies: p.dietary.allergies,
            dietaryRestrictions: p.dietary.dietaryRestrictions,
            dislikedFoods: p.dietary.dislikedFoods,
            cuisinePreferences: p.dietary.cuisinePreferences,
            foodBudget: p.dietary.foodBudget,
            healthConditions: p.health.conditions,
            healthNotes: p.health.notes,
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
        report.profilesImported = 1;
      }

      // 2. Custom foods (idempotent by externalKey)
      const customFoodMap = new Map<string, string>();
      for (const cf of payload.customFoods) {
        const upserted = await tx.customFood.upsert({
          where: { userId_externalKey: { userId, externalKey: cf.id } },
          update: {
            name: cf.name,
            normalizedName: cf.normalizedName,
          },
          create: {
            userId,
            externalKey: cf.id,
            name: cf.name,
            normalizedName: cf.normalizedName,
            category: cf.category,
            cuisine: cf.cuisine,
            description: cf.description,
            servingSize: cf.servingSize,
            servingUnit: cf.servingUnit,
            caloriesPer100g: cf.caloriesPer100g,
            proteinPer100g: cf.proteinPer100g,
            carbsPer100g: cf.carbsPer100g,
            fatPer100g: cf.fatPer100g,
            fiberPer100g: cf.fiberPer100g ?? null,
            sugarPer100g: cf.sugarPer100g ?? null,
            dietaryTags: cf.dietaryTags,
            allergens: cf.allergens,
            isVerified: false,
          },
        });
        customFoodMap.set(cf.id, upserted.id);
        report.customFoodsImported += 1;
      }

      // 3. Preferences
      if (payload.foodPreferences) {
        await tx.foodPreference.upsert({
          where: { userId },
          update: {
            favoriteFoodIds: payload.foodPreferences.favoriteFoodIds,
            recentSearches: payload.foodPreferences.recentSearches,
          },
          create: {
            userId,
            favoriteFoodIds: payload.foodPreferences.favoriteFoodIds,
            recentSearches: payload.foodPreferences.recentSearches,
            preferredCuisines: payload.profile?.dietary.cuisinePreferences ?? [],
          },
        });
      }

      // 4. Meal logs (preserving historical snapshots & local date keys)
      for (const entry of payload.mealLogs) {
        const exists = await tx.mealLog.findUnique({
          where: { userId_externalKey: { userId, externalKey: entry.id } },
          select: { id: true },
        });
        if (exists) {
          report.skippedRecords += 1;
          continue;
        }

        const mappedCustomFoodId = entry.foodId ? customFoodMap.get(entry.foodId) ?? null : null;
        await tx.mealLog.create({
          data: {
            userId,
            externalKey: entry.id,
            mealType: entry.mealType,
            localDateKey: entry.dateKey,
            loggedAt: new Date(entry.loggedAt),
            notes: entry.notes ?? null,
            items: {
              create: [
                {
                  foodId: mappedCustomFoodId || entry.isCustomFoodSnapshot ? null : entry.foodId,
                  customFoodId: mappedCustomFoodId,
                  foodNameSnapshot: entry.foodNameSnapshot,
                  quantity: entry.quantity,
                  quantityUnit: entry.quantityUnit,
                  quantityInGrams: entry.quantityInGrams,
                  servingLabel: entry.servingLabel ?? null,
                  calories: entry.calories,
                  protein: entry.protein,
                  carbohydrates: entry.carbohydrates,
                  fat: entry.fat,
                  fiber: entry.fiber,
                  sugar: entry.sugar,
                  isCustomFoodSnapshot: entry.isCustomFoodSnapshot,
                  isVerifiedSnapshot: entry.isVerifiedSnapshot,
                },
              ],
            },
          },
        });
        report.mealEntriesImported += 1;
      }

      // 5. Weight logs
      for (const w of payload.weightLogs) {
        await tx.weightLog.upsert({
          where: { userId_localDateKey: { userId, localDateKey: w.date } },
          update: {
            weightKg: w.weightKg,
            bodyFatPct: w.bodyFatPct ?? null,
            muscleMassKg: w.muscleMassKg ?? null,
          },
          create: {
            userId,
            externalKey: w.id,
            localDateKey: w.date,
            weightKg: w.weightKg,
            bodyFatPct: w.bodyFatPct ?? null,
            muscleMassKg: w.muscleMassKg ?? null,
          },
        });
        report.weightRecordsImported += 1;
      }

      // 6. Hydration logs
      for (const h of payload.hydrationLogs) {
        const exists = await tx.hydrationLog.findUnique({
          where: { userId_externalKey: { userId, externalKey: h.id } },
          select: { id: true },
        });
        if (exists) {
          report.skippedRecords += 1;
          continue;
        }
        await tx.hydrationLog.create({
          data: {
            userId,
            externalKey: h.id,
            localDateKey: h.dateKey,
            amountMl: h.amountMl,
            label: h.label,
          },
        });
        report.hydrationRecordsImported += 1;
      }

      // 7. Activity / workout logs
      for (const wo of payload.workoutLogs) {
        const exists = await tx.workoutLog.findUnique({
          where: { userId_externalKey: { userId, externalKey: wo.id } },
          select: { id: true },
        });
        if (exists) {
          report.skippedRecords += 1;
          continue;
        }
        await tx.workoutLog.create({
          data: {
            userId,
            externalKey: wo.id,
            title: wo.title,
            type: wo.type,
            durationMin: wo.durationMin,
            caloriesBurned: wo.caloriesBurned,
            intensity: wo.intensity,
            localDateKey: wo.dateKey,
          },
        });
        report.activityRecordsImported += 1;
      }

      // 8. Sleep logs
      for (const sl of payload.sleepLogs) {
        await tx.sleepLog.upsert({
          where: { userId_localDateKey: { userId, localDateKey: sl.date } },
          update: {
            durationHours: sl.durationHours,
            score: sl.score,
            deepMin: sl.deepMin,
            remMin: sl.remMin,
            lightMin: sl.lightMin,
            awakeMin: sl.awakeMin,
            bedtime: sl.bedtime,
            wakeTime: sl.wakeTime,
          },
          create: {
            userId,
            externalKey: sl.date,
            localDateKey: sl.date,
            durationHours: sl.durationHours,
            score: sl.score,
            deepMin: sl.deepMin,
            remMin: sl.remMin,
            lightMin: sl.lightMin,
            awakeMin: sl.awakeMin,
            bedtime: sl.bedtime,
            wakeTime: sl.wakeTime,
          },
        });
        report.sleepRecordsImported += 1;
      }

      await tx.dataMigrationRecord.upsert({
        where: { userId_migrationKey: { userId, migrationKey: payload.migrationKey } },
        update: {
          status: "completed",
          reportJson: report as unknown as Prisma.InputJsonValue,
        },
        create: {
          userId,
          migrationKey: payload.migrationKey,
          migrationVersion: 1,
          status: "completed",
          reportJson: report as unknown as Prisma.InputJsonValue,
        },
      });
    });

    return NextResponse.json({ alreadyMigrated: false, report });
  } catch {
    return NextResponse.json(
      { error: "Migration failed and was rolled back. Your local data was not modified." },
      { status: 500 }
    );
  }
}
