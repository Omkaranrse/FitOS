import { calculatePersonalizedTargets } from "../../lib/goal-engine";
import { splitCommaList } from "./schemas";
import type { OnboardingDraft, OnboardingFormData, UserHealthProfile } from "./types";

const PROFILE_STORAGE_KEY = "fitos-user-health-profile-v1";
const DRAFT_STORAGE_KEY = "fitos-onboarding-draft-v1";

/**
 * Repository boundary so localStorage can be swapped for a PostgreSQL-backed
 * API client in a future milestone without refactoring UI components.
 */
export interface ProfileRepository {
  loadProfile(): UserHealthProfile | null;
  saveProfile(profile: UserHealthProfile): void;
  clearProfile(): void;
  loadDraft(): OnboardingDraft | null;
  saveDraft(draft: OnboardingDraft): void;
  clearDraft(): void;
}

export const localProfileRepository: ProfileRepository = {
  loadProfile() {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as UserHealthProfile;
      if (parsed?.schemaVersion !== 1 || !parsed.personal || !parsed.calculatedTargets) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  },
  saveProfile(profile) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota issues
    }
  },
  clearProfile() {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // Ignore
    }
  },
  loadDraft() {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as OnboardingDraft;
      if (typeof parsed?.currentStep !== "number" || !parsed.data) return null;
      return parsed;
    } catch {
      return null;
    }
  },
  saveDraft(draft) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore
    }
  },
  clearDraft() {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  },
};

export function buildUserHealthProfile(
  form: OnboardingFormData,
  nowIso = new Date().toISOString()
): UserHealthProfile {
  const calculatedTargets = calculatePersonalizedTargets(
    {
      age: form.age,
      heightCm: form.heightCm,
      weightKg: form.weightKg,
      targetWeightKg: form.targetWeightKg,
      biologicalSex: form.biologicalSex,
      primaryGoal: form.primaryGoal,
      activityLevel: form.activityLevel,
      workoutFrequencyPerWeek: form.workoutFrequencyPerWeek,
      targetTimelineWeeks: form.targetTimelineWeeks,
      wakeUpTime: form.wakeUpTime,
      sleepTime: form.sleepTime,
    },
    nowIso
  );

  return {
    schemaVersion: 1,
    onboardingCompleted: true,
    onboardingCompletedAt: nowIso,
    updatedAt: nowIso,
    personal: {
      name: form.name.trim(),
      age: form.age,
      biologicalSex: form.biologicalSex,
    },
    measurements: {
      heightCm: form.heightCm,
      weightKg: form.weightKg,
      targetWeightKg: form.targetWeightKg,
    },
    goals: {
      primaryGoal: form.primaryGoal,
      targetTimelineWeeks: form.targetTimelineWeeks,
    },
    lifestyle: {
      activityLevel: form.activityLevel,
      occupation: form.occupation.trim(),
      workoutFrequencyPerWeek: form.workoutFrequencyPerWeek,
      workoutExperience: form.workoutExperience,
      wakeUpTime: form.wakeUpTime,
      sleepTime: form.sleepTime,
      workSchedule: form.workSchedule.trim(),
      workoutTiming: form.workoutTiming,
    },
    dietary: {
      foodPreference: form.foodPreference,
      eggsPreference: form.foodPreference === "vegan" ? "no_eggs" : form.eggsPreference,
      allergies: splitCommaList(form.allergiesText),
      dietaryRestrictions: splitCommaList(form.dietaryRestrictionsText),
      dislikedFoods: splitCommaList(form.dislikedFoodsText),
      cuisinePreferences: form.cuisinePreferences,
      foodBudget: form.foodBudget,
    },
    health: {
      conditions: splitCommaList(form.healthConditionsText),
      notes: form.healthNotes.trim(),
    },
    calculatedTargets,
  };
}

export function profileToOnboardingForm(profile: UserHealthProfile): OnboardingFormData {
  return {
    name: profile.personal.name,
    age: profile.personal.age,
    heightCm: profile.measurements.heightCm,
    weightKg: profile.measurements.weightKg,
    biologicalSex: profile.personal.biologicalSex,
    primaryGoal: profile.goals.primaryGoal,
    targetWeightKg: profile.measurements.targetWeightKg,
    targetTimelineWeeks: profile.goals.targetTimelineWeeks,
    activityLevel: profile.lifestyle.activityLevel,
    occupation: profile.lifestyle.occupation,
    workoutFrequencyPerWeek: profile.lifestyle.workoutFrequencyPerWeek,
    workoutExperience: profile.lifestyle.workoutExperience,
    foodPreference: profile.dietary.foodPreference,
    eggsPreference: profile.dietary.eggsPreference,
    allergiesText: profile.dietary.allergies.join(", "),
    dietaryRestrictionsText: profile.dietary.dietaryRestrictions.join(", "),
    dislikedFoodsText: profile.dietary.dislikedFoods.join(", "),
    cuisinePreferences: profile.dietary.cuisinePreferences,
    foodBudget: profile.dietary.foodBudget,
    wakeUpTime: profile.lifestyle.wakeUpTime,
    sleepTime: profile.lifestyle.sleepTime,
    workSchedule: profile.lifestyle.workSchedule,
    workoutTiming: profile.lifestyle.workoutTiming,
    healthConditionsText: profile.health.conditions.join(", "),
    healthNotes: profile.health.notes,
  };
}
