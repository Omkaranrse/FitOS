import type {
  ActivityLevel,
  BiologicalSex,
  CalculatedTargets,
  PrimaryGoal,
} from "@/features/profile/types";

export const GOAL_ENGINE_VERSION = "1.0.0";

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  extra_active: 1.9,
};

const BASE_STEPS_BY_ACTIVITY: Record<ActivityLevel, number> = {
  sedentary: 7000,
  lightly_active: 8500,
  moderately_active: 10000,
  very_active: 11500,
  extra_active: 12500,
};

/**
 * Safety guardrails to prevent unsafe aggressive weight loss/gain recommendations.
 */
const MAX_SAFE_DEFICIT_KCAL = 500;
const MAX_SAFE_SURPLUS_KCAL = 350;
const KCAL_PER_KG_ESTIMATE = 7700;

export interface GoalCalculationInput {
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  biologicalSex: BiologicalSex;
  primaryGoal: PrimaryGoal;
  activityLevel: ActivityLevel;
  workoutFrequencyPerWeek: number;
  targetTimelineWeeks?: number;
  wakeUpTime?: string;
  sleepTime?: string;
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  if (weightKg <= 0 || heightCm <= 0) return 0;
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

export function classifyBmi(bmi: number): CalculatedTargets["bmiCategory"] {
  if (bmi < 18.5) return "underweight";
  if (bmi < 25) return "normal";
  if (bmi < 30) return "overweight";
  return "obese";
}

/**
 * Mifflin-St Jeor equation (1990).
 * For `prefer_not_to_say`, uses the exact midpoint between male (+5) and female (-161)
 * constants (-78), and records that approximation explicitly in `assumptions`.
 */
export function calculateEstimatedBmr(
  weightKg: number,
  heightCm: number,
  age: number,
  biologicalSex: BiologicalSex
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const sexConstant =
    biologicalSex === "male" ? 5 : biologicalSex === "female" ? -161 : -78;
  return Math.round(base + sexConstant);
}

export function calculateEstimatedTdee(
  bmr: number,
  activityLevel: ActivityLevel
): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

export function getMinimumSafeCalories(biologicalSex: BiologicalSex): number {
  if (biologicalSex === "male") return 1500;
  if (biologicalSex === "female") return 1200;
  return 1350;
}

export function calculateSleepTargetHours(
  wakeUpTime?: string,
  sleepTime?: string
): number {
  if (!wakeUpTime || !sleepTime) return 8;
  const [wh, wm] = wakeUpTime.split(":").map(Number);
  const [sh, sm] = sleepTime.split(":").map(Number);
  if ([wh, wm, sh, sm].some((n) => Number.isNaN(n))) return 8;

  const wakeMin = wh * 60 + wm;
  const sleepMin = sh * 60 + sm;
  let diff = wakeMin - sleepMin;
  if (diff <= 0) diff += 24 * 60;
  const hours = diff / 60;
  // Clamp to sensible wellness guidance band
  return Number(Math.min(9.5, Math.max(7, hours)).toFixed(1));
}

export function calculateHydrationMl(
  weightKg: number,
  workoutFrequencyPerWeek: number
): number {
  // Baseline ~35 ml/kg + modest activity adjustment, clamped safely.
  const baseline = weightKg * 35;
  const trainingBonus = Math.min(600, workoutFrequencyPerWeek * 75);
  const rounded = Math.round((baseline + trainingBonus) / 50) * 50;
  return Math.min(4500, Math.max(1800, rounded));
}

export function calculateDailySteps(
  activityLevel: ActivityLevel,
  primaryGoal: PrimaryGoal
): number {
  const base = BASE_STEPS_BY_ACTIVITY[activityLevel];
  if (primaryGoal === "weight_loss" || primaryGoal === "fat_loss_muscle_retention") {
    return Math.min(13000, base + 500);
  }
  return base;
}

export function calculatePersonalizedTargets(
  input: GoalCalculationInput,
  calculatedAt = new Date().toISOString()
): CalculatedTargets {
  const bmi = calculateBmi(input.weightKg, input.heightCm);
  const bmiCategory = classifyBmi(bmi);
  const estimatedBmr = calculateEstimatedBmr(
    input.weightKg,
    input.heightCm,
    input.age,
    input.biologicalSex
  );
  const estimatedTdee = calculateEstimatedTdee(estimatedBmr, input.activityLevel);
  const minCalories = getMinimumSafeCalories(input.biologicalSex);

  const assumptions: string[] = [
    "BMR is estimated using the Mifflin-St Jeor equation from age, height, weight, and biological sex input.",
    "TDEE applies a standard lifestyle activity multiplier to BMR; real expenditure varies day to day.",
    "BMI is a general screening ratio and does not directly measure muscle mass or body composition.",
    "These figures are non-medical wellness starting points and should be adjusted based on real trends over 2–4 weeks.",
  ];
  if (input.biologicalSex === "prefer_not_to_say") {
    assumptions.push(
      "Because biological sex was left unspecified, BMR uses the midpoint between the standard male and female equation constants."
    );
  }

  const safetyNotes: string[] = [];
  const weightDiff = input.targetWeightKg - input.weightKg;
  let dailyAdjustment = 0;

  if (input.primaryGoal === "weight_loss") {
    dailyAdjustment = -450;
  } else if (input.primaryGoal === "fat_loss_muscle_retention") {
    dailyAdjustment = -350;
  } else if (input.primaryGoal === "muscle_gain") {
    dailyAdjustment = 275;
  } else if (input.primaryGoal === "weight_maintenance") {
    dailyAdjustment = 0;
  } else {
    // general_fitness: mild nudge toward target if meaningfully different, otherwise maintenance
    if (weightDiff < -2) dailyAdjustment = -200;
    else if (weightDiff > 2) dailyAdjustment = 150;
  }

  // Respect user timeline only within safe capped boundaries
  if (
    input.targetTimelineWeeks &&
    input.targetTimelineWeeks > 0 &&
    Math.abs(weightDiff) >= 0.5 &&
    input.primaryGoal !== "weight_maintenance"
  ) {
    const requestedDaily = (weightDiff * KCAL_PER_KG_ESTIMATE) / (input.targetTimelineWeeks * 7);
    if (requestedDaily < -MAX_SAFE_DEFICIT_KCAL) {
      dailyAdjustment = -MAX_SAFE_DEFICIT_KCAL;
      safetyNotes.push(
        `Your requested pace exceeds a moderate deficit, so FitOS capped the initial deficit at ${MAX_SAFE_DEFICIT_KCAL} kcal/day (~0.45 kg/week).`
      );
    } else if (requestedDaily > MAX_SAFE_SURPLUS_KCAL) {
      dailyAdjustment = MAX_SAFE_SURPLUS_KCAL;
      safetyNotes.push(
        `Your requested surplus was moderated to +${MAX_SAFE_SURPLUS_KCAL} kcal/day to support steady, lean progress.`
      );
    } else {
      dailyAdjustment = Math.round(requestedDaily / 25) * 25;
    }
  }

  let targetCalories = Math.round((estimatedTdee + dailyAdjustment) / 25) * 25;
  if (targetCalories < minCalories) {
    targetCalories = minCalories;
    safetyNotes.push(
      `Calories were set to a conservative minimum floor of ${minCalories} kcal/day. Avoid aggressive deficits without professional guidance.`
    );
  }

  // Macro calculation: protein anchored to bodyweight/goal, fat 25-28%, carbs remainder
  const proteinPerKg =
    input.primaryGoal === "fat_loss_muscle_retention"
      ? 2.0
      : input.primaryGoal === "muscle_gain"
        ? 1.9
        : input.primaryGoal === "weight_loss"
          ? 1.8
          : 1.6;

  // Use lower of current or target weight slightly for higher weights so protein stays practical
  const proteinReferenceKg =
    input.weightKg > 110 ? Math.max(input.targetWeightKg, 100) : input.weightKg;
  const proteinGrams = Math.round(Math.min(220, Math.max(60, proteinReferenceKg * proteinPerKg)));

  const fatShare = input.primaryGoal === "muscle_gain" ? 0.25 : 0.27;
  const fatGrams = Math.round(Math.max(45, (targetCalories * fatShare) / 9));

  const remainingForCarbs = Math.max(200, targetCalories - proteinGrams * 4 - fatGrams * 9);
  const carbsGrams = Math.round(remainingForCarbs / 4);

  const actualDelta = targetCalories - estimatedTdee;
  const weeklyRateKg =
    input.primaryGoal === "weight_maintenance" || Math.abs(actualDelta) < 25
      ? 0
      : Number(((actualDelta * 7) / KCAL_PER_KG_ESTIMATE).toFixed(2));

  let estimatedWeeksToGoal: number | undefined;
  if (Math.abs(weightDiff) >= 0.5 && Math.abs(weeklyRateKg) >= 0.1) {
    const movingTowardGoal =
      (weightDiff < 0 && weeklyRateKg < 0) || (weightDiff > 0 && weeklyRateKg > 0);
    if (movingTowardGoal) {
      estimatedWeeksToGoal = Math.ceil(Math.abs(weightDiff / weeklyRateKg));
    }
  }

  return {
    bmi,
    bmiCategory,
    estimatedBmr,
    estimatedTdee,
    targetCalories,
    proteinGrams,
    carbsGrams,
    fatGrams,
    waterMl: calculateHydrationMl(input.weightKg, input.workoutFrequencyPerWeek),
    dailySteps: calculateDailySteps(input.activityLevel, input.primaryGoal),
    sleepHours: calculateSleepTargetHours(input.wakeUpTime, input.sleepTime),
    weeklyRateKg,
    estimatedWeeksToGoal,
    assumptions,
    safetyNotes,
    formulaVersion: GOAL_ENGINE_VERSION,
    calculatedAt,
  };
}
