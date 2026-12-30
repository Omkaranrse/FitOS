"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { INITIAL_WELLNESS_STATE } from "@/data/mock-data";
import type {
  SettingsFormValues,
  AddMealFormValues,
  LogWeightFormValues,
  LogWorkoutFormValues,
} from "./schemas-bridge";
import type { CoachMessage, WaterLogEntry, WellnessState } from "./types";
import type { OnboardingFormData, UserHealthProfile } from "@/features/profile/types";
import {
  buildUserHealthProfile,
  localProfileRepository,
} from "@/features/profile/profile-repository";
import { GOAL_LABELS } from "@/features/profile/labels";
import {
  addRecentSearch,
  localFoodRepository,
  toggleFavoriteFood,
} from "@/features/nutrition/repositories/food-repository";
import { localMealRepository } from "@/features/nutrition/repositories/meal-repository";
import type {
  DailyNutritionTotals,
  FoodRecord,
  FoodSearchPreferences,
  MealLogEntry,
  MealType,
  ServingOption,
} from "@/features/nutrition/types/nutrition-types";
import type { CustomFoodFormValues } from "@/features/nutrition/schemas/nutrition-schemas";
import {
  buildCustomFoodRecord,
  canDeleteCustomFood,
  createMealLogEntry,
  deleteMealEntry,
  duplicateMealEntry,
  filterMealsByDate,
  getDailyTotalsForDate,
  getRecentLoggedFoodIds,
  updateMealEntryQuantity,
} from "@/features/nutrition/services/meal-service";
import { getLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";
import {
  INITIAL_SYNC_STATUS,
  type SyncStatusSnapshot,
} from "@/lib/sync/sync-status";
import { resolveAccountTransition } from "@/lib/sync/account-transition";
import {
  createCloudMeal,
  createCloudTracking,
  deleteCloudCustomFood,
  deleteCloudMeal,
  deleteCloudTracking,
  fetchCloudSnapshot,
  mapCloudMealsToEntries,
  saveCloudCustomFood,
  saveCloudPreferences,
  saveCloudProfile,
} from "@/lib/sync/cloud-client";
import { generateId } from "@/lib/utils";
import {
  calculateNutritionBalance,
  calculatePercentage,
  calculateReadinessScore,
} from "@/lib/wellness-math";

const STORAGE_KEY = "fitos-wellness-state-v1";

interface WellnessContextValue {
  state: WellnessState;
  hydrated: boolean;
  syncStatus: SyncStatusSnapshot;
  sessionUser: { id: string; email?: string | null; name?: string | null } | null;
  userProfile: UserHealthProfile | null;
  onboardingCompleted: boolean;
  // Milestone 3 — real nutrition database & meal logging
  allFoods: FoodRecord[];
  customFoods: FoodRecord[];
  foodPrefs: FoodSearchPreferences;
  mealLogs: MealLogEntry[];
  todaysMealLogs: MealLogEntry[];
  todayDateKey: string;
  recentLoggedFoodIds: string[];
  dailyNutrition: DailyNutritionTotals;
  // Derived KPIs (strictly from real logged entries)
  macroTotals: { calories: number; protein: number; carbs: number; fat: number };
  waterTotalMl: number;
  waterPct: number;
  caloriePct: number;
  stepsPct: number;
  readinessScore: number;
  latestWeightKg: number;
  latestSleep: WellnessState["sleepHistory"][number];
  unreadNotifications: number;
  // Profile & onboarding
  completeOnboarding: (form: OnboardingFormData) => UserHealthProfile;
  clearOnboardingProfile: () => void;
  refreshCloudSync: () => Promise<void>;
  logoutAndClearState: () => Promise<void>;
  // Nutrition actions
  logFoodEntry: (input: {
    food: FoodRecord;
    mealType: MealType;
    servingOption: ServingOption;
    quantity: number;
    dateKey?: string;
    timeLabel?: string;
    notes?: string;
  }) => MealLogEntry;
  updateLoggedMealQuantity: (entryId: string, newQuantityInGrams: number) => void;
  deleteLoggedMeal: (entryId: string) => void;
  duplicateLoggedMeal: (entryId: string, targetDateKey?: string, targetMealType?: MealType) => void;
  saveCustomFood: (values: CustomFoodFormValues, existingId?: string) => FoodRecord;
  deleteCustomFood: (foodId: string) => { ok: boolean; reason?: string };
  recordRecentSearch: (query: string) => void;
  toggleFavoriteFoodById: (foodId: string) => void;
  // Legacy-compatible quick meal logger (writes into real mealLogs — no double counting)
  addMeal: (values: AddMealFormValues) => void;
  removeMeal: (id: string) => void;
  // Other wellness actions
  addWater: (amountMl: number, label?: string) => void;
  undoLastWater: () => void;
  logWeight: (values: LogWeightFormValues) => void;
  logWorkout: (values: LogWorkoutFormValues) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  sendCoachMessage: (text: string) => void;
  updateSettings: (values: SettingsFormValues) => void;
  resetMockData: () => void;
}

const WellnessContext = createContext<WellnessContextValue | null>(null);

function applyProfileToWellnessState(
  prev: WellnessState,
  profile: UserHealthProfile
): WellnessState {
  const targets = profile.calculatedTargets;
  const todayIso = getLocalDateKey();
  const todayLabel = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  const existingWeight = prev.weightHistory.filter((w) => w.date !== todayIso);
  const weightHistory = [
    ...existingWeight,
    {
      id: `wt-${todayIso}`,
      date: todayIso,
      label: todayLabel,
      weightKg: Number(profile.measurements.weightKg.toFixed(1)),
      bodyFatPct: prev.weightHistory[prev.weightHistory.length - 1]?.bodyFatPct,
      muscleMassKg: prev.weightHistory[prev.weightHistory.length - 1]?.muscleMassKg,
    },
  ].sort((a, b) => a.date.localeCompare(b.date));

  return {
    ...prev,
    profile: {
      ...prev.profile,
      name: profile.personal.name,
      roleLabel: "Personalized Profile",
      age: profile.personal.age,
      heightCm: profile.measurements.heightCm,
      weeklyFocus: `${GOAL_LABELS[profile.goals.primaryGoal].title} · ${GOAL_LABELS[profile.goals.primaryGoal].subtitle}`,
    },
    goals: {
      ...prev.goals,
      calories: targets.targetCalories,
      proteinGrams: targets.proteinGrams,
      carbsGrams: targets.carbsGrams,
      fatGrams: targets.fatGrams,
      waterMl: targets.waterMl,
      steps: targets.dailySteps,
      sleepHours: targets.sleepHours,
      targetWeightKg: profile.measurements.targetWeightKg,
    },
    weightHistory,
  };
}

function generateMockCoachReply(
  prompt: string,
  state: WellnessState,
  macroProtein: number,
  waterMl: number,
  userProfile: UserHealthProfile | null,
  loggedMealsCount: number
): string {
  const lower = prompt.toLowerCase();
  const remainingProtein = Math.max(0, Math.round(state.goals.proteinGrams - macroProtein));
  const remainingWater = Math.max(0, state.goals.waterMl - waterMl);
  const latestSleep = state.sleepHistory[state.sleepHistory.length - 1];
  const dietNote = userProfile
    ? ` (${userProfile.dietary.foodPreference.replace("_", " ")} preference)`
    : "";

  if (lower.includes("protein") || lower.includes("dinner") || lower.includes("meal")) {
    return remainingProtein > 0
      ? `Based on ${loggedMealsCount} real meal log${loggedMealsCount === 1 ? "" : "s"} today, you have ${remainingProtein}g of protein remaining${dietNote}. Consider adding paneer, tofu, moong dal chilla, Greek yogurt, or boiled soya chunks from the Nutrition database.`
      : `You have already reached your ${state.goals.proteinGrams}g protein target today. Focus on fiber-rich vegetables and steady hydration for the rest of the evening.`;
  }

  if (lower.includes("workout") || lower.includes("train") || lower.includes("recovery")) {
    return `With a ${latestSleep.score} sleep score and ${state.hrvMs} ms HRV, your readiness supports a focused 40–50 minute moderate strength session or a brisk Zone 2 incline walk.`;
  }

  if (lower.includes("sleep") || lower.includes("wind-down") || lower.includes("evening")) {
    const avg = (
      state.sleepHistory.reduce((acc, d) => acc + d.durationHours, 0) / state.sleepHistory.length
    ).toFixed(1);
    return `Your 7-day sleep average is ${avg}h against your ${state.goals.sleepHours}h target. Try dimming screens 45 minutes before bedtime (${userProfile?.lifestyle.sleepTime ?? "23:00"}).`;
  }

  if (lower.includes("water") || lower.includes("hydrat")) {
    return remainingWater > 0
      ? `You're at ${(waterMl / 1000).toFixed(2)} L out of ${(state.goals.waterMl / 1000).toFixed(1)} L. Two calm glasses spaced before dinner will bring you right to target.`
      : `Hydration target reached! Keep sipping lightly if you train later today.`;
  }

  return `You have ${loggedMealsCount} logged meal${loggedMealsCount === 1 ? "" : "s"} today (${Math.round(macroProtein)}g protein), ${(waterMl / 1000).toFixed(2)} L hydration, and ${state.stepsToday.toLocaleString()} steps.`;
}

function formatNowTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

export function WellnessProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status: sessionStatus } = useSession();
  const activeUserId = session?.user?.id ?? null;
  const sessionUserName = session?.user?.name ?? null;

  const [state, setState] = useState<WellnessState>(INITIAL_WELLNESS_STATE);
  const [userProfile, setUserProfile] = useState<UserHealthProfile | null>(null);
  const [customFoods, setCustomFoods] = useState<FoodRecord[]>([]);
  const [foodPrefs, setFoodPrefs] = useState<FoodSearchPreferences>({
    recentSearches: [],
    favoriteFoodIds: [],
  });
  const [mealLogs, setMealLogs] = useState<MealLogEntry[]>([]);
  const [todayDateKey, setTodayDateKey] = useState<string>("2026-12-30");
  const [syncStatus, setSyncStatus] = useState<SyncStatusSnapshot>(INITIAL_SYNC_STATUS);
  const [hydrated, setHydrated] = useState(false);

  const lastUserIdRef = useRef<string | null>(null);
  const initializedRef = useRef(false);

  const loadGuestData = useCallback(() => {
    setTodayDateKey(getLocalDateKey());
    const savedProfile = localProfileRepository.loadProfile();
    const savedCustomFoods = localFoodRepository.loadCustomFoods();
    const savedFoodPrefs = localFoodRepository.loadPreferences();
    const savedMealLogs = localMealRepository.loadEntries();
    const saved = window.localStorage.getItem(STORAGE_KEY);

    let nextState = INITIAL_WELLNESS_STATE;
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<WellnessState>;
      if (parsed && parsed.profile && parsed.goals) {
        nextState = { ...INITIAL_WELLNESS_STATE, ...parsed };
      }
    }
    if (savedProfile?.onboardingCompleted) {
      setUserProfile(savedProfile);
      nextState = applyProfileToWellnessState(nextState, savedProfile);
    } else {
      setUserProfile(null);
    }

    setCustomFoods(savedCustomFoods);
    setFoodPrefs(savedFoodPrefs);
    setMealLogs(savedMealLogs);
    setState(nextState);
    setSyncStatus({
      mode: "guest",
      state: "local_only",
      lastSyncedAt: null,
      errorMessage: null,
    });
  }, []);

  const refreshCloudSync = useCallback(async () => {
    if (!activeUserId) {
      loadGuestData();
      return;
    }

    setSyncStatus((prev) => ({
      ...prev,
      mode: "cloud",
      state: typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "syncing",
      errorMessage: null,
    }));

    try {
      const snap = await fetchCloudSnapshot();
      const cloudMeals = mapCloudMealsToEntries(snap.meals);
      setMealLogs(cloudMeals);
      setFoodPrefs({
        favoriteFoodIds: snap.preferences.favoriteFoodIds ?? [],
        recentSearches: snap.preferences.recentSearches ?? [],
      });

      if (snap.profile) {
        const p = snap.profile as Record<string, unknown>;
        const targets = p.calculatedTargetsJson as UserHealthProfile["calculatedTargets"] | undefined;
        if (targets) {
          const rebuilt: UserHealthProfile = {
            schemaVersion: 1,
            onboardingCompleted: true,
            updatedAt: String(p.updatedAt ?? new Date().toISOString()),
            personal: {
              name: String(p.displayName ?? sessionUserName ?? "Member"),
              age: Number(p.age ?? 28),
              biologicalSex: (p.biologicalSex as UserHealthProfile["personal"]["biologicalSex"]) ?? "prefer_not_to_say",
            },
            measurements: {
              heightCm: Number(p.heightCm ?? 170),
              weightKg: Number(p.weightKg ?? 70),
              targetWeightKg: Number(p.targetWeightKg ?? 68),
            },
            goals: {
              primaryGoal: (p.primaryGoal as UserHealthProfile["goals"]["primaryGoal"]) ?? "general_fitness",
              targetTimelineWeeks: p.targetTimelineWeeks ? Number(p.targetTimelineWeeks) : undefined,
            },
            lifestyle: {
              activityLevel: (p.activityLevel as UserHealthProfile["lifestyle"]["activityLevel"]) ?? "moderately_active",
              occupation: String(p.occupation ?? ""),
              workoutFrequencyPerWeek: Number(p.workoutFrequencyPerWeek ?? 3),
              workoutExperience: (p.workoutExperience as UserHealthProfile["lifestyle"]["workoutExperience"]) ?? "intermediate",
              wakeUpTime: String(p.wakeUpTime ?? "07:00"),
              sleepTime: String(p.sleepTime ?? "23:00"),
              workSchedule: String(p.workSchedule ?? ""),
              workoutTiming: (p.workoutTiming as UserHealthProfile["lifestyle"]["workoutTiming"]) ?? "flexible",
            },
            dietary: {
              foodPreference: (p.foodPreference as UserHealthProfile["dietary"]["foodPreference"]) ?? "vegetarian",
              eggsPreference: (p.eggsPreference as UserHealthProfile["dietary"]["eggsPreference"]) ?? "eats_eggs",
              allergies: Array.isArray(p.allergies) ? (p.allergies as string[]) : [],
              dietaryRestrictions: Array.isArray(p.dietaryRestrictions) ? (p.dietaryRestrictions as string[]) : [],
              dislikedFoods: Array.isArray(p.dislikedFoods) ? (p.dislikedFoods as string[]) : [],
              cuisinePreferences: Array.isArray(p.cuisinePreferences) ? (p.cuisinePreferences as string[]) : [],
              foodBudget: (p.foodBudget as UserHealthProfile["dietary"]["foodBudget"]) ?? "moderate",
            },
            health: {
              conditions: Array.isArray(p.healthConditions) ? (p.healthConditions as string[]) : [],
              notes: String(p.healthNotes ?? ""),
            },
            calculatedTargets: targets,
          };
          setUserProfile(rebuilt);
          setState((prev) => applyProfileToWellnessState(prev, rebuilt));
        }
      }

      setSyncStatus({
        mode: "cloud",
        state: "synced",
        lastSyncedAt: new Date().toISOString(),
        errorMessage: null,
      });
    } catch (err) {
      const offline = typeof navigator !== "undefined" && !navigator.onLine;
      setSyncStatus({
        mode: "cloud",
        state: offline ? "offline" : "error",
        lastSyncedAt: null,
        errorMessage:
          err instanceof Error ? err.message : "Failed to load your cloud data.",
      });
    }
  }, [activeUserId, loadGuestData, sessionUserName]);

  const logoutAndClearState = useCallback(async () => {
    // Immediately clear authenticated in-memory state before ending the session
    setUserProfile(null);
    setCustomFoods([]);
    setMealLogs([]);
    setFoodPrefs({ recentSearches: [], favoriteFoodIds: [] });
    setState(INITIAL_WELLNESS_STATE);
    lastUserIdRef.current = null;
    await signOut({ callbackUrl: "/login" });
  }, []);

  // Auth-aware startup & safe account-switch transition
  useEffect(() => {
    if (sessionStatus === "loading") return;

    const transition = resolveAccountTransition(
      lastUserIdRef.current,
      activeUserId,
      initializedRef.current
    );

    if (transition.action === "none") return;

    const id = window.setTimeout(() => {
      try {
        initializedRef.current = true;
        lastUserIdRef.current = activeUserId;

        if (
          transition.action === "clear_and_load_cloud" ||
          transition.action === "clear_to_guest"
        ) {
          // Clear previous user's sensitive state immediately
          setUserProfile(null);
          setCustomFoods([]);
          setMealLogs([]);
          setFoodPrefs({ recentSearches: [], favoriteFoodIds: [] });
          setState(INITIAL_WELLNESS_STATE);
        }

        if (transition.action === "load_guest" || transition.action === "clear_to_guest") {
          loadGuestData();
        } else {
          void refreshCloudSync();
        }
      } catch {
        // Ignore malformed storage and keep defaults
      } finally {
        setHydrated(true);
      }
    }, 0);

    return () => window.clearTimeout(id);
  }, [sessionStatus, activeUserId, loadGuestData, refreshCloudSync]);

  // Reflect browser online/offline changes for cloud mode
  useEffect(() => {
    const handleOffline = () => {
      setSyncStatus((prev) =>
        prev.mode === "cloud" ? { ...prev, state: "offline" } : prev
      );
    };
    const handleOnline = () => {
      if (activeUserId) {
        void refreshCloudSync();
      }
    };
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [activeUserId, refreshCloudSync]);

  // Persist to localStorage ONLY in guest mode (never silently cache authenticated cloud data as guest)
  useEffect(() => {
    if (!hydrated || activeUserId) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state, hydrated, activeUserId]);

  useEffect(() => {
    if (!hydrated || activeUserId) return;
    localMealRepository.saveEntries(mealLogs);
  }, [mealLogs, hydrated, activeUserId]);

  useEffect(() => {
    if (!hydrated || activeUserId) return;
    localFoodRepository.saveCustomFoods(customFoods);
  }, [customFoods, hydrated, activeUserId]);

  useEffect(() => {
    if (!hydrated || activeUserId) return;
    localFoodRepository.savePreferences(foodPrefs);
  }, [foodPrefs, hydrated, activeUserId]);

  const completeOnboarding = useCallback(
    (form: OnboardingFormData): UserHealthProfile => {
      const profile = buildUserHealthProfile(form);
      if (activeUserId) {
        void saveCloudProfile(form)
          .then(() => {
            setSyncStatus({
              mode: "cloud",
              state: "synced",
              lastSyncedAt: new Date().toISOString(),
              errorMessage: null,
            });
          })
          .catch((err) => {
            setSyncStatus({
              mode: "cloud",
              state: "error",
              lastSyncedAt: null,
              errorMessage:
                err instanceof Error ? err.message : "Failed to save profile to cloud.",
            });
          });
      } else {
        localProfileRepository.saveProfile(profile);
        localProfileRepository.clearDraft();
      }
      setUserProfile(profile);
      setState((prev) => applyProfileToWellnessState(prev, profile));
      return profile;
    },
    [activeUserId]
  );

  const clearOnboardingProfile = useCallback(() => {
    localProfileRepository.clearProfile();
    localProfileRepository.clearDraft();
    setUserProfile(null);
    setState((prev) => ({
      ...prev,
      profile: INITIAL_WELLNESS_STATE.profile,
      goals: INITIAL_WELLNESS_STATE.goals,
    }));
  }, []);

  const logFoodEntry = useCallback(
    (input: {
      food: FoodRecord;
      mealType: MealType;
      servingOption: ServingOption;
      quantity: number;
      dateKey?: string;
      timeLabel?: string;
      notes?: string;
    }) => {
      const dateKey = input.dateKey ?? getLocalDateKey();
      const entry = createMealLogEntry({ ...input, dateKey });
      setMealLogs((prev) => [...prev, entry]);

      if (activeUserId) {
        setSyncStatus((prev) => ({ ...prev, mode: "cloud", state: "syncing", errorMessage: null }));
        void createCloudMeal({
          mealType: input.mealType,
          localDateKey: dateKey,
          notes: input.notes,
          items: [
            {
              foodId: input.food.isCustom ? undefined : input.food.id,
              customFoodId: input.food.isCustom ? input.food.id : undefined,
              quantity: input.quantity,
              quantityUnit: input.servingOption.unit,
              quantityInGrams: entry.quantityInGrams,
              servingLabel: input.servingOption.label,
            },
          ],
        })
          .then((res) => {
            const [mapped] = mapCloudMealsToEntries([res.meal]);
            if (mapped) {
              setMealLogs((prev) => prev.map((m) => (m.id === entry.id ? mapped : m)));
            }
            setSyncStatus({
              mode: "cloud",
              state: "synced",
              lastSyncedAt: new Date().toISOString(),
              errorMessage: null,
            });
          })
          .catch((err) => {
            // Roll back failed optimistic insert — never fake persistence
            setMealLogs((prev) => prev.filter((m) => m.id !== entry.id));
            setSyncStatus({
              mode: "cloud",
              state: "error",
              lastSyncedAt: null,
              errorMessage: err instanceof Error ? err.message : "Failed to save meal to cloud.",
            });
          });
      }

      return entry;
    },
    [activeUserId]
  );

  const updateLoggedMealQuantity = useCallback((entryId: string, newQuantityInGrams: number) => {
    setMealLogs((prev) => updateMealEntryQuantity(prev, entryId, newQuantityInGrams));
  }, []);

  const deleteLoggedMeal = useCallback(
    (entryId: string) => {
      const snapshot = mealLogs;
      setMealLogs((prev) => deleteMealEntry(prev, entryId));
      if (activeUserId) {
        setSyncStatus((prev) => ({ ...prev, mode: "cloud", state: "syncing", errorMessage: null }));
        void deleteCloudMeal(entryId)
          .then(() => {
            setSyncStatus({
              mode: "cloud",
              state: "synced",
              lastSyncedAt: new Date().toISOString(),
              errorMessage: null,
            });
          })
          .catch((err) => {
            setMealLogs(snapshot);
            setSyncStatus({
              mode: "cloud",
              state: "error",
              lastSyncedAt: null,
              errorMessage: err instanceof Error ? err.message : "Failed to delete meal from cloud.",
            });
          });
      }
    },
    [activeUserId, mealLogs]
  );

  const duplicateLoggedMeal = useCallback(
    (entryId: string, targetDateKey?: string, targetMealType?: MealType) => {
      setMealLogs((prev) =>
        duplicateMealEntry(prev, entryId, targetDateKey ?? getLocalDateKey(), targetMealType)
      );
    },
    []
  );

  const saveCustomFood = useCallback(
    (values: CustomFoodFormValues, existingId?: string) => {
      const record = buildCustomFoodRecord(values, existingId);
      const prevFoods = customFoods;
      setCustomFoods((prev) =>
        existingId ? prev.map((f) => (f.id === existingId ? record : f)) : [record, ...prev]
      );
      if (activeUserId) {
        setSyncStatus((prev) => ({ ...prev, mode: "cloud", state: "syncing", errorMessage: null }));
        void saveCloudCustomFood(values, existingId)
          .then(() => {
            setSyncStatus({
              mode: "cloud",
              state: "synced",
              lastSyncedAt: new Date().toISOString(),
              errorMessage: null,
            });
          })
          .catch((err) => {
            setCustomFoods(prevFoods);
            setSyncStatus({
              mode: "cloud",
              state: "error",
              lastSyncedAt: null,
              errorMessage: err instanceof Error ? err.message : "Failed to save custom food.",
            });
          });
      }
      return record;
    },
    [activeUserId, customFoods]
  );

  const deleteCustomFood = useCallback(
    (foodId: string): { ok: boolean; reason?: string } => {
      if (!canDeleteCustomFood(foodId, mealLogs)) {
        return {
          ok: false,
          reason:
            "This custom food is referenced by logged meal history. Delete those meal entries first or edit the food.",
        };
      }
      const prevFoods = customFoods;
      setCustomFoods((prev) => prev.filter((f) => f.id !== foodId));
      if (activeUserId) {
        setSyncStatus((prev) => ({ ...prev, mode: "cloud", state: "syncing", errorMessage: null }));
        void deleteCloudCustomFood(foodId)
          .then(() => {
            setSyncStatus({
              mode: "cloud",
              state: "synced",
              lastSyncedAt: new Date().toISOString(),
              errorMessage: null,
            });
          })
          .catch((err) => {
            setCustomFoods(prevFoods);
            setSyncStatus({
              mode: "cloud",
              state: "error",
              lastSyncedAt: null,
              errorMessage: err instanceof Error ? err.message : "Failed to delete custom food.",
            });
          });
      }
      return { ok: true };
    },
    [activeUserId, customFoods, mealLogs]
  );

  const recordRecentSearch = useCallback(
    (query: string) => {
      setFoodPrefs((prev) => {
        const next = addRecentSearch(prev, query);
        if (activeUserId) {
          void saveCloudPreferences({ recentSearches: next.recentSearches }).catch(() => {});
        }
        return next;
      });
    },
    [activeUserId]
  );

  const toggleFavoriteFoodById = useCallback(
    (foodId: string) => {
      setFoodPrefs((prev) => {
        const next = toggleFavoriteFood(prev, foodId);
        if (activeUserId) {
          void saveCloudPreferences({ favoriteFoodIds: next.favoriteFoodIds }).catch(() => {});
        }
        return next;
      });
    },
    [activeUserId]
  );

  // Compatibility bridge for Meal Planner "Log This Meal" — writes to real mealLogs
  const addMeal = useCallback((values: AddMealFormValues) => {
    const now = new Date();
    const entry: MealLogEntry = {
      id: generateId("mlog"),
      foodId: null,
      foodNameSnapshot: values.name,
      mealType: values.category,
      dateKey: getLocalDateKey(now),
      quantity: 1,
      quantityUnit: "bowl",
      quantityInGrams: 100,
      servingLabel: "1 planned serving (snapshot)",
      calories: values.calories,
      protein: values.protein,
      carbohydrates: values.carbs,
      fat: values.fat,
      fiber: 0,
      sugar: 0,
      isCustomFoodSnapshot: true,
      isVerifiedSnapshot: false,
      loggedAt: now.toISOString(),
      timeLabel: values.time || formatNowTime(),
      notes: values.notes,
    };
    setMealLogs((prev) => [...prev, entry]);
  }, []);

  const removeMeal = useCallback((id: string) => {
    setMealLogs((prev) => deleteMealEntry(prev, id));
  }, []);

  const addWater = useCallback(
    (amountMl: number, label = "Quick Add") => {
      const entry: WaterLogEntry = {
        id: generateId("water"),
        amountMl,
        time: formatNowTime(),
        label,
      };
      setState((prev) => ({ ...prev, waterLogs: [...prev.waterLogs, entry] }));
      if (activeUserId) {
        setSyncStatus((prev) => ({ ...prev, mode: "cloud", state: "syncing", errorMessage: null }));
        void createCloudTracking({
          kind: "hydration",
          localDateKey: getLocalDateKey(),
          amountMl,
          label,
        })
          .then((res) => {
            const dbId = typeof res.record.id === "string" ? res.record.id : entry.id;
            setState((prev) => ({
              ...prev,
              waterLogs: prev.waterLogs.map((w) => (w.id === entry.id ? { ...w, id: dbId } : w)),
            }));
            setSyncStatus({
              mode: "cloud",
              state: "synced",
              lastSyncedAt: new Date().toISOString(),
              errorMessage: null,
            });
          })
          .catch((err) => {
            setState((prev) => ({
              ...prev,
              waterLogs: prev.waterLogs.filter((w) => w.id !== entry.id),
            }));
            setSyncStatus({
              mode: "cloud",
              state: "error",
              lastSyncedAt: null,
              errorMessage: err instanceof Error ? err.message : "Failed to save hydration log.",
            });
          });
      }
    },
    [activeUserId]
  );

  const undoLastWater = useCallback(() => {
    const last = state.waterLogs[state.waterLogs.length - 1];
    if (!last) return;
    setState((prev) => ({ ...prev, waterLogs: prev.waterLogs.slice(0, -1) }));
    if (activeUserId) {
      void deleteCloudTracking(last.id, "hydration").catch((err) => {
        setState((prev) => ({ ...prev, waterLogs: [...prev.waterLogs, last] }));
        setSyncStatus({
          mode: "cloud",
          state: "error",
          lastSyncedAt: null,
          errorMessage: err instanceof Error ? err.message : "Failed to delete hydration entry.",
        });
      });
    }
  }, [activeUserId, state.waterLogs]);

  const logWeight = useCallback(
    (values: LogWeightFormValues) => {
      const d = new Date(`${values.date}T08:00:00Z`);
      const label = Number.isNaN(d.getTime())
        ? values.date
        : d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
      const prevWeights = state.weightHistory;
      setState((prev) => {
        const existing = prev.weightHistory.filter((w) => w.date !== values.date);
        const next = [
          ...existing,
          {
            id: `wt-${values.date}`,
            date: values.date,
            label,
            weightKg: Number(values.weightKg.toFixed(1)),
            bodyFatPct:
              values.bodyFatPct === undefined || Number.isNaN(values.bodyFatPct)
                ? prev.weightHistory[prev.weightHistory.length - 1]?.bodyFatPct
                : Number(values.bodyFatPct),
            muscleMassKg: prev.weightHistory[prev.weightHistory.length - 1]?.muscleMassKg,
          },
        ].sort((a, b) => a.date.localeCompare(b.date));
        return { ...prev, weightHistory: next };
      });
      if (activeUserId) {
        setSyncStatus((prev) => ({ ...prev, mode: "cloud", state: "syncing", errorMessage: null }));
        void createCloudTracking({
          kind: "weight",
          localDateKey: values.date,
          weightKg: Number(values.weightKg.toFixed(1)),
          bodyFatPct:
            values.bodyFatPct === undefined || Number.isNaN(values.bodyFatPct)
              ? undefined
              : Number(values.bodyFatPct),
        })
          .then(() => {
            setSyncStatus({
              mode: "cloud",
              state: "synced",
              lastSyncedAt: new Date().toISOString(),
              errorMessage: null,
            });
          })
          .catch((err) => {
            setState((prev) => ({ ...prev, weightHistory: prevWeights }));
            setSyncStatus({
              mode: "cloud",
              state: "error",
              lastSyncedAt: null,
              errorMessage: err instanceof Error ? err.message : "Failed to save weight log.",
            });
          });
      }
    },
    [activeUserId, state.weightHistory]
  );

  const logWorkout = useCallback(
    (values: LogWorkoutFormValues) => {
      const tempId = generateId("wo");
      setState((prev) => ({
        ...prev,
        activeCaloriesBurned: prev.activeCaloriesBurned + values.caloriesBurned,
        workouts: [
          {
            id: tempId,
            title: values.title,
            type: values.type,
            durationMin: values.durationMin,
            caloriesBurned: values.caloriesBurned,
            intensity: values.intensity,
            time: formatNowTime(),
            dateLabel: "Today",
          },
          ...prev.workouts,
        ],
      }));
      if (activeUserId) {
        setSyncStatus((prev) => ({ ...prev, mode: "cloud", state: "syncing", errorMessage: null }));
        void createCloudTracking({
          kind: "workout",
          localDateKey: getLocalDateKey(),
          title: values.title,
          type: values.type,
          durationMin: values.durationMin,
          caloriesBurned: values.caloriesBurned,
          intensity: values.intensity,
        })
          .then((res) => {
            const dbId = typeof res.record.id === "string" ? res.record.id : tempId;
            setState((prev) => ({
              ...prev,
              workouts: prev.workouts.map((w) => (w.id === tempId ? { ...w, id: dbId } : w)),
            }));
            setSyncStatus({
              mode: "cloud",
              state: "synced",
              lastSyncedAt: new Date().toISOString(),
              errorMessage: null,
            });
          })
          .catch((err) => {
            setState((prev) => ({
              ...prev,
              activeCaloriesBurned: prev.activeCaloriesBurned - values.caloriesBurned,
              workouts: prev.workouts.filter((w) => w.id !== tempId),
            }));
            setSyncStatus({
              mode: "cloud",
              state: "error",
              lastSyncedAt: null,
              errorMessage: err instanceof Error ? err.message : "Failed to save workout.",
            });
          });
      }
    },
    [activeUserId]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const sendCoachMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const todaysTotals = getDailyTotalsForDate(mealLogs, todayDateKey);
      setState((prev) => {
        const waterMl = prev.waterLogs.reduce((acc, w) => acc + w.amountMl, 0);
        const userMsg: CoachMessage = {
          id: generateId("msg-u"),
          role: "user",
          content: trimmed,
          timestamp: formatNowTime(),
        };
        const assistantMsg: CoachMessage = {
          id: generateId("msg-a"),
          role: "assistant",
          content: generateMockCoachReply(
            trimmed,
            prev,
            todaysTotals.protein,
            waterMl,
            userProfile,
            todaysTotals.entryCount
          ),
          timestamp: formatNowTime(),
          tag: "Simulated AI",
        };
        return {
          ...prev,
          coachMessages: [...prev.coachMessages, userMsg, assistantMsg],
        };
      });
    },
    [mealLogs, todayDateKey, userProfile]
  );

  const updateSettings = useCallback((values: SettingsFormValues) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        name: values.name,
        location: values.location,
        weeklyFocus: values.weeklyFocus,
        unitSystem: values.unitSystem,
        notificationsEnabled: values.notificationsEnabled,
        hydrationReminders: values.hydrationReminders,
        sleepReminders: values.sleepReminders,
      },
      goals: {
        ...prev.goals,
        calories: values.calories,
        proteinGrams: values.proteinGrams,
        carbsGrams: values.carbsGrams,
        fatGrams: values.fatGrams,
        waterMl: values.waterMl,
        steps: values.steps,
        activeMinutes: values.activeMinutes,
        sleepHours: values.sleepHours,
        targetWeightKg: values.targetWeightKg,
      },
    }));
  }, []);

  const resetMockData = useCallback(() => {
    localProfileRepository.clearProfile();
    localProfileRepository.clearDraft();
    localFoodRepository.clearCustomData();
    localMealRepository.clearEntries();
    setUserProfile(null);
    setCustomFoods([]);
    setFoodPrefs({ recentSearches: [], favoriteFoodIds: [] });
    setMealLogs([]);
    setState(INITIAL_WELLNESS_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const value = useMemo<WellnessContextValue>(() => {
    const allFoods = localFoodRepository.getAllFoods(customFoods);
    const todaysMealLogs = filterMealsByDate(mealLogs, todayDateKey);
    const dailyNutrition = getDailyTotalsForDate(mealLogs, todayDateKey);
    const recentLoggedFoodIds = getRecentLoggedFoodIds(mealLogs, 12);

    const macroTotals = {
      calories: dailyNutrition.calories,
      protein: dailyNutrition.protein,
      carbs: dailyNutrition.carbohydrates,
      fat: dailyNutrition.fat,
    };

    const waterTotalMl = state.waterLogs.reduce((acc, entry) => acc + entry.amountMl, 0);
    const waterPct = calculatePercentage(waterTotalMl, state.goals.waterMl);
    const caloriePct = calculatePercentage(macroTotals.calories, state.goals.calories);
    const stepsPct = calculatePercentage(state.stepsToday, state.goals.steps);
    const latestSleep = state.sleepHistory[state.sleepHistory.length - 1];
    const latestWeightKg =
      state.weightHistory[state.weightHistory.length - 1]?.weightKg ?? state.goals.targetWeightKg;
    const nutritionBalancePct = calculateNutritionBalance(macroTotals, state.goals);
    const readinessScore = calculateReadinessScore({
      hydrationPct: waterPct,
      sleepScore: latestSleep?.score ?? 85,
      activityPct: stepsPct,
      nutritionBalancePct,
    });
    const unreadNotifications = state.notifications.filter((n) => !n.read).length;

    return {
      state,
      hydrated,
      syncStatus,
      sessionUser: activeUserId
        ? { id: activeUserId, email: session?.user?.email, name: session?.user?.name }
        : null,
      userProfile,
      onboardingCompleted: Boolean(userProfile?.onboardingCompleted),
      allFoods,
      customFoods,
      foodPrefs,
      mealLogs,
      todaysMealLogs,
      todayDateKey,
      recentLoggedFoodIds,
      dailyNutrition,
      macroTotals,
      waterTotalMl,
      waterPct,
      caloriePct,
      stepsPct,
      readinessScore,
      latestWeightKg,
      latestSleep,
      unreadNotifications,
      completeOnboarding,
      clearOnboardingProfile,
      refreshCloudSync,
      logoutAndClearState,
      logFoodEntry,
      updateLoggedMealQuantity,
      deleteLoggedMeal,
      duplicateLoggedMeal,
      saveCustomFood,
      deleteCustomFood,
      recordRecentSearch,
      toggleFavoriteFoodById,
      addMeal,
      removeMeal,
      addWater,
      undoLastWater,
      logWeight,
      logWorkout,
      markNotificationRead,
      markAllNotificationsRead,
      sendCoachMessage,
      updateSettings,
      resetMockData,
    };
  }, [
    state,
    hydrated,
    syncStatus,
    activeUserId,
    session?.user?.email,
    session?.user?.name,
    userProfile,
    customFoods,
    foodPrefs,
    mealLogs,
    todayDateKey,
    completeOnboarding,
    clearOnboardingProfile,
    refreshCloudSync,
    logoutAndClearState,
    logFoodEntry,
    updateLoggedMealQuantity,
    deleteLoggedMeal,
    duplicateLoggedMeal,
    saveCustomFood,
    deleteCustomFood,
    recordRecentSearch,
    toggleFavoriteFoodById,
    addMeal,
    removeMeal,
    addWater,
    undoLastWater,
    logWeight,
    logWorkout,
    markNotificationRead,
    markAllNotificationsRead,
    sendCoachMessage,
    updateSettings,
    resetMockData,
  ]);

  return <WellnessContext.Provider value={value}>{children}</WellnessContext.Provider>;
}

export function useWellness(): WellnessContextValue {
  const ctx = useContext(WellnessContext);
  if (!ctx) {
    throw new Error("useWellness must be used inside WellnessProvider");
  }
  return ctx;
}
