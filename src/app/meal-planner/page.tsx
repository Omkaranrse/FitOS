"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { MockDataNotice } from "@/components/shared/mock-data-notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWellness } from "@/features/wellness/wellness-provider";
import { STATIC_FOOD_CATALOG } from "@/features/nutrition/data/food-catalog";
import {
  formatLocalDateHeading,
  roundForDisplay,
  shiftLocalDateKey,
} from "@/features/nutrition/services/nutrition-calculator";
import { RECIPE_CATALOG } from "@/features/meal-planner/data/recipe-catalog";
import { resolveRecipeNutrition } from "@/features/meal-planner/services/recipe-calculator";
import { generatePersonalizedMealPlan } from "@/features/meal-planner/services/meal-plan-generator";
import { generateGroceryList } from "@/features/meal-planner/services/grocery-service";
import type {
  GroceryCategory,
  GroceryItemRecord,
  MealPlanGeneratorSettings,
  MealPlanRecord,
  PlannedMealRecord,
  RecipeDefinition,
  ResolvedRecipeNutrition,
} from "@/features/meal-planner/types/meal-planner-types";
import { GeneratePlanDialog } from "@/features/meal-planner/components/generate-plan-dialog";
import { SwapMealDialog } from "@/features/meal-planner/components/swap-meal-dialog";
import { RecipeDetailDialog } from "@/features/meal-planner/components/recipe-detail-dialog";
import { GroceryListPanel } from "@/features/meal-planner/components/grocery-list-panel";
import {
  addCloudGroceryItem,
  createCloudMealPlan,
  deleteCloudGroceryItem,
  deleteCloudPlannedMeal,
  fetchCloudMealPlans,
  generateCloudGroceryList,
  logCloudPlannedMeal,
  updateCloudGroceryItem,
  updateCloudPlannedMeal,
  type CloudGroceryItemRecord,
  type CloudMealPlanRecord,
} from "@/lib/sync/cloud-client";
import { cn, formatNumber } from "@/lib/utils";

const PLAN_STORAGE_KEY = "fitos-meal-plan-v1";
const foodMap = new Map(STATIC_FOOD_CATALOG.map((f) => [f.id, f]));
const recipeMap = new Map(RECIPE_CATALOG.map((r) => [r.id, r]));

function mapCloudPlan(cp: CloudMealPlanRecord): MealPlanRecord {
  return {
    id: cp.id,
    name: cp.name,
    startDateKey: cp.startDateKey,
    durationDays: cp.durationDays,
    createdAt: cp.createdAt,
    updatedAt: cp.updatedAt,
    meals: cp.plannedMeals.map((pm) => {
      const recipe = recipeMap.get(pm.recipeId);
      const servings = Number(pm.servings);
      const nutrition: ResolvedRecipeNutrition = recipe
        ? resolveRecipeNutrition(recipe, servings)
        : {
            calories: Number(pm.calories),
            protein: Number(pm.protein),
            carbohydrates: Number(pm.carbs),
            fat: Number(pm.fat),
            fiber: 0,
            sugar: 0,
            estimatedCostInr: 0,
            dietaryTags: [],
            allergens: [],
            missingFoodIds: [pm.recipeId],
          };
      return {
        id: pm.id,
        dateKey: pm.dateKey,
        mealType: pm.mealType,
        recipeId: pm.recipeId,
        title: pm.title,
        servings,
        isPrepared: pm.isPrepared,
        loggedMealId: pm.loggedMealId,
        nutrition,
        thumbnail: recipe?.thumbnail ?? "/images/meals/lunch.svg",
      };
    }),
  };
}

function mapCloudGroceryItems(items: CloudGroceryItemRecord[]): GroceryItemRecord[] {
  return items.map((i) => ({
    id: i.id,
    name: i.name,
    quantity: Number(i.quantity),
    unit: i.unit,
    category: (i.category as GroceryCategory) || "Pantry",
    estimatedCostInr: Number(i.estimatedCostInr),
    isPurchased: i.isPurchased,
    isCustom: i.unit === "unit",
  }));
}

export default function MealPlannerPage() {
  const {
    state,
    userProfile,
    todayDateKey,
    logFoodEntry,
    refreshCloudSync,
    sessionUser,
    hydrated,
  } = useWellness();

  const [plan, setPlan] = useState<MealPlanRecord | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [groceryListId, setGroceryListId] = useState<string | null>(null);
  const [cloudGroceries, setCloudGroceries] = useState<GroceryItemRecord[]>([]);
  const [customGroceries, setCustomGroceries] = useState<GroceryItemRecord[]>([]);
  const [purchasedKeys, setPurchasedKeys] = useState<Set<string>>(new Set());
  const [busyMealIds, setBusyMealIds] = useState<Set<string>>(new Set());
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const lastUserIdRef = useRef<string | null>(null);

  const loadCloudPlans = useCallback(async () => {
    setLoadingCloud(true);
    setActionError(null);
    try {
      const res = await fetchCloudMealPlans();
      const latest = res.plans[0];
      if (latest) {
        const mapped = mapCloudPlan(latest);
        setPlan(mapped);
        setSelectedDateKey(mapped.startDateKey);
        if (latest.groceryList) {
          setGroceryListId(latest.groceryList.id);
          setCloudGroceries(mapCloudGroceryItems(latest.groceryList.items));
        } else {
          setGroceryListId(null);
          setCloudGroceries([]);
        }
      } else {
        setPlan(null);
        setGroceryListId(null);
        setCloudGroceries([]);
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to load your saved cloud meal plans."
      );
    } finally {
      setLoadingCloud(false);
    }
  }, []);

  // Auth-aware startup & strict account-switch isolation
  useEffect(() => {
    if (!hydrated) return;
    const currentUid = sessionUser?.id ?? null;

    if (lastUserIdRef.current !== currentUid) {
      // Immediately clear previous user's meal planner & grocery state
      setPlan(null);
      setGroceryListId(null);
      setCloudGroceries([]);
      setCustomGroceries([]);
      setPurchasedKeys(new Set());
      setActionError(null);
      lastUserIdRef.current = currentUid;
    }

    const id = window.setTimeout(() => {
      if (currentUid) {
        void loadCloudPlans();
        return;
      }

      // Guest mode: load from versioned localStorage
      try {
        const raw = window.localStorage.getItem(PLAN_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as MealPlanRecord;
          if (parsed?.meals && Array.isArray(parsed.meals)) {
            setPlan(parsed);
            setSelectedDateKey(parsed.startDateKey);
            return;
          }
        }
      } catch {
        // Ignore malformed local plan
      }

      const initial = generatePersonalizedMealPlan({
        startDateKey: todayDateKey,
        profile: userProfile,
        targetCalories: state.goals.calories,
        targetProtein: state.goals.proteinGrams,
        settings: {
          durationDays: 7,
          mealsPerDay: 4,
          foodPreference: userProfile?.dietary.foodPreference ?? "vegetarian",
          excludeEggs: userProfile?.dietary.eggsPreference === "no_eggs",
          preferredCuisines: userProfile?.dietary.cuisinePreferences ?? ["Indian"],
          maxCookMinutes: 30,
          budget: userProfile?.dietary.foodBudget ?? "moderate",
          allowRepetition: false,
        },
      });
      setPlan(initial);
      setSelectedDateKey(initial.startDateKey);
    }, 0);
    return () => window.clearTimeout(id);
  }, [
    hydrated,
    sessionUser?.id,
    loadCloudPlans,
    todayDateKey,
    userProfile,
    state.goals.calories,
    state.goals.proteinGrams,
  ]);

  // Persist to localStorage ONLY in guest mode
  useEffect(() => {
    if (!plan || sessionUser) return;
    try {
      window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
    } catch {
      // Ignore quota errors
    }
  }, [plan, sessionUser]);

  const activeDateKey = selectedDateKey ?? plan?.startDateKey ?? todayDateKey;

  const dayKeys = useMemo(() => {
    if (!plan) return [];
    return Array.from({ length: plan.durationDays }, (_, i) =>
      shiftLocalDateKey(plan.startDateKey, i)
    );
  }, [plan]);

  const mealsForDay = useMemo(
    () => (plan ? plan.meals.filter((m) => m.dateKey === activeDateKey) : []),
    [plan, activeDateKey]
  );

  const dayTotals = useMemo(
    () =>
      mealsForDay.reduce(
        (acc, m) => ({
          calories: acc.calories + m.nutrition.calories,
          protein: acc.protein + m.nutrition.protein,
          carbs: acc.carbs + m.nutrition.carbohydrates,
          fat: acc.fat + m.nutrition.fat,
          cost: acc.cost + m.nutrition.estimatedCostInr,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0, cost: 0 }
      ),
    [mealsForDay]
  );

  const groceries = useMemo(() => {
    if (sessionUser) {
      return cloudGroceries;
    }
    if (!plan) return customGroceries;
    const aggregated = generateGroceryList(plan, purchasedKeys);
    return [...aggregated, ...customGroceries];
  }, [sessionUser, cloudGroceries, plan, purchasedKeys, customGroceries]);

  const syncCloudGroceries = useCallback(async (planId: string) => {
    try {
      const res = await generateCloudGroceryList(planId);
      setGroceryListId(res.groceryList.id);
      setCloudGroceries(mapCloudGroceryItems(res.groceryList.items));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to refresh cloud grocery list."
      );
    }
  }, []);

  const setMealBusy = (mealId: string, busy: boolean) => {
    setBusyMealIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(mealId);
      else next.delete(mealId);
      return next;
    });
  };

  const handleGenerate = async (settings: MealPlanGeneratorSettings) => {
    setActionError(null);
    const start = plan?.startDateKey ?? todayDateKey;
    const nextPlan = generatePersonalizedMealPlan({
      startDateKey: start,
      settings,
      profile: userProfile,
      targetCalories: state.goals.calories,
      targetProtein: state.goals.proteinGrams,
    });

    if (!sessionUser) {
      setPlan(nextPlan);
      setSelectedDateKey(nextPlan.startDateKey);
      return;
    }

    setLoadingCloud(true);
    try {
      const res = await createCloudMealPlan({
        name: nextPlan.name,
        startDateKey: nextPlan.startDateKey,
        durationDays: nextPlan.durationDays,
        meals: nextPlan.meals.map((m) => ({
          dateKey: m.dateKey,
          mealType: m.mealType,
          recipeId: m.recipeId,
          servings: m.servings,
          isPrepared: m.isPrepared,
        })),
      });
      const saved = mapCloudPlan(res.plan);
      setPlan(saved);
      setSelectedDateKey(saved.startDateKey);
      await syncCloudGroceries(saved.id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to save meal plan to cloud."
      );
    } finally {
      setLoadingCloud(false);
    }
  };

  const handleAdjustServings = async (mealId: string, delta: number) => {
    if (!plan || busyMealIds.has(mealId)) return;
    const target = plan.meals.find((m) => m.id === mealId);
    if (!target) return;
    const recipe = recipeMap.get(target.recipeId);
    if (!recipe) return;

    const nextServings = Number(Math.min(4, Math.max(0.5, target.servings + delta)).toFixed(2));
    const prevPlan = plan;
    setActionError(null);

    setPlan({
      ...plan,
      meals: plan.meals.map((m) =>
        m.id === mealId
          ? { ...m, servings: nextServings, nutrition: resolveRecipeNutrition(recipe, nextServings) }
          : m
      ),
    });

    if (sessionUser) {
      setMealBusy(mealId, true);
      try {
        await updateCloudPlannedMeal(mealId, { servings: nextServings });
        await syncCloudGroceries(plan.id);
      } catch (err) {
        setPlan(prevPlan);
        setActionError(
          err instanceof Error ? err.message : "Failed to update serving size."
        );
      } finally {
        setMealBusy(mealId, false);
      }
    }
  };

  const handleSwapMeal = async (
    mealId: string,
    recipe: RecipeDefinition,
    nutrition: ResolvedRecipeNutrition
  ) => {
    if (!plan || busyMealIds.has(mealId)) return;
    const prevPlan = plan;
    setActionError(null);

    setPlan({
      ...plan,
      meals: plan.meals.map((m) =>
        m.id === mealId
          ? {
              ...m,
              recipeId: recipe.id,
              title: recipe.name,
              nutrition,
              thumbnail: recipe.thumbnail,
              isPrepared: false,
            }
          : m
      ),
    });

    if (sessionUser) {
      setMealBusy(mealId, true);
      try {
        await updateCloudPlannedMeal(mealId, { recipeId: recipe.id, isPrepared: false });
        await syncCloudGroceries(plan.id);
      } catch (err) {
        setPlan(prevPlan);
        setActionError(err instanceof Error ? err.message : "Failed to swap meal.");
      } finally {
        setMealBusy(mealId, false);
      }
    }
  };

  const handleTogglePrepared = async (mealId: string) => {
    if (!plan || busyMealIds.has(mealId)) return;
    const target = plan.meals.find((m) => m.id === mealId);
    if (!target) return;
    const nextPrepared = !target.isPrepared;
    const prevPlan = plan;
    setActionError(null);

    setPlan({
      ...plan,
      meals: plan.meals.map((m) =>
        m.id === mealId ? { ...m, isPrepared: nextPrepared } : m
      ),
    });

    if (sessionUser) {
      setMealBusy(mealId, true);
      try {
        await updateCloudPlannedMeal(mealId, { isPrepared: nextPrepared });
      } catch (err) {
        setPlan(prevPlan);
        setActionError(err instanceof Error ? err.message : "Failed to update prep status.");
      } finally {
        setMealBusy(mealId, false);
      }
    }
  };

  const handleRemoveMeal = async (mealId: string) => {
    if (!plan || busyMealIds.has(mealId)) return;
    const prevPlan = plan;
    setActionError(null);
    setPlan({ ...plan, meals: plan.meals.filter((m) => m.id !== mealId) });

    if (sessionUser) {
      setMealBusy(mealId, true);
      try {
        await deleteCloudPlannedMeal(mealId);
        await syncCloudGroceries(plan.id);
      } catch (err) {
        setPlan(prevPlan);
        setActionError(err instanceof Error ? err.message : "Failed to delete planned meal.");
      } finally {
        setMealBusy(mealId, false);
      }
    }
  };

  // Atomic idempotent one-click meal logging
  const handleLogPlannedMeal = async (meal: PlannedMealRecord) => {
    if (meal.loggedMealId || busyMealIds.has(meal.id)) return;
    setActionError(null);

    if (sessionUser) {
      setMealBusy(meal.id, true);
      try {
        const res = await logCloudPlannedMeal(meal.id);
        setPlan((prev) =>
          prev
            ? {
                ...prev,
                meals: prev.meals.map((m) =>
                  m.id === meal.id
                    ? { ...m, loggedMealId: res.plannedMeal.loggedMealId, isPrepared: true }
                    : m
                ),
              }
            : prev
        );
        await refreshCloudSync();
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : "Failed to log planned meal to diary."
        );
      } finally {
        setMealBusy(meal.id, false);
      }
      return;
    }

    // Guest mode local logging
    const recipe = recipeMap.get(meal.recipeId);
    if (!recipe) return;
    const scale = meal.servings / Math.max(1, recipe.baseServings);
    let firstId = "logged";
    for (const ing of recipe.ingredients) {
      const food = foodMap.get(ing.foodId);
      if (!food) continue;
      const grams = ing.quantityGrams * scale;
      const entry = logFoodEntry({
        food,
        mealType: meal.mealType,
        dateKey: meal.dateKey,
        quantity: grams,
        servingOption: {
          id: `${ing.foodId}-plan-g`,
          label: `${Math.round(grams)} ${ing.unit}`,
          unit: ing.unit,
          gramsEquivalent: 1,
          isApproximate: false,
        },
        notes: `Logged from Meal Planner (${recipe.name})`,
      });
      firstId = entry.id;
    }
    setPlan((prev) =>
      prev
        ? {
            ...prev,
            meals: prev.meals.map((m) =>
              m.id === meal.id ? { ...m, loggedMealId: firstId, isPrepared: true } : m
            ),
          }
        : prev
    );
  };

  const shiftPlanWeek = (deltaDays: number) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const nextStart = shiftLocalDateKey(prev.startDateKey, deltaDays);
      setSelectedDateKey(nextStart);
      return {
        ...prev,
        startDateKey: nextStart,
        meals: prev.meals.map((m) => ({
          ...m,
          dateKey: shiftLocalDateKey(m.dateKey, deltaDays),
        })),
      };
    });
  };

  const handleToggleGroceryPurchased = async (id: string) => {
    setActionError(null);
    if (sessionUser) {
      const target = cloudGroceries.find((g) => g.id === id);
      if (!target) return;
      const prev = cloudGroceries;
      setCloudGroceries((cur) =>
        cur.map((i) => (i.id === id ? { ...i, isPurchased: !i.isPurchased } : i))
      );
      try {
        await updateCloudGroceryItem(id, { isPurchased: !target.isPurchased });
      } catch (err) {
        setCloudGroceries(prev);
        setActionError(err instanceof Error ? err.message : "Failed to update grocery item.");
      }
      return;
    }

    if (id.startsWith("custom-groc-")) {
      setCustomGroceries((prev) =>
        prev.map((i) => (i.id === id ? { ...i, isPurchased: !i.isPurchased } : i))
      );
      return;
    }
    const target = groceries.find((g) => g.id === id);
    if (!target) return;
    const key = `${target.name.toLowerCase()}::${target.unit}`;
    setPurchasedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleAddCustomGrocery = async (
    name: string,
    quantity: number,
    unit: "g" | "ml" | "unit"
  ) => {
    setActionError(null);
    if (sessionUser && plan) {
      try {
        let listId = groceryListId;
        if (!listId) {
          const created = await generateCloudGroceryList(plan.id);
          listId = created.groceryList.id;
          setGroceryListId(listId);
        }
        const res = await addCloudGroceryItem(listId, {
          name,
          quantity,
          unit,
          category: "Pantry",
          estimatedCostInr: 0,
        });
        setCloudGroceries((prev) => [...prev, ...mapCloudGroceryItems([res.item])]);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : "Failed to add grocery item.");
      }
      return;
    }

    setCustomGroceries((prev) => [
      ...prev,
      {
        id: `custom-groc-${Date.now().toString(36)}`,
        name,
        quantity,
        unit,
        category: "Pantry",
        estimatedCostInr: 0,
        isPurchased: false,
        isCustom: true,
      },
    ]);
  };

  const handleRemoveGrocery = async (id: string) => {
    setActionError(null);
    if (sessionUser) {
      const prev = cloudGroceries;
      setCloudGroceries((cur) => cur.filter((i) => i.id !== id));
      try {
        await deleteCloudGroceryItem(id);
      } catch (err) {
        setCloudGroceries(prev);
        setActionError(err instanceof Error ? err.message : "Failed to delete grocery item.");
      }
      return;
    }
    setCustomGroceries((prev) => prev.filter((i) => i.id !== id));
  };

  return (
    <AppShell>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <MockDataNotice className="mb-2" />
          <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
            Meal Planner
          </h1>
          <p className="mt-1 text-sm text-[#000000]">
            {userProfile
              ? `Personalized for ${userProfile.personal.name} · Target ${formatNumber(state.goals.calories)} kcal / ${state.goals.proteinGrams}g protein`
              : "Calculated from FitOS catalog records. Complete onboarding for personalized targets."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-[#000000] bg-[#FFFFFF] p-1">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => shiftPlanWeek(-7)}
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2 text-xs font-medium text-[#000000] tabular-nums">
              {plan ? plan.startDateKey : todayDateKey}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => shiftPlanWeek(7)}
              aria-label="Next week"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <GeneratePlanDialog profile={userProfile} onGenerate={handleGenerate} />
        </div>
      </div>

      {actionError && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-3 text-xs text-[#000000]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {loadingCloud && (
        <div className="mb-4 flex items-center gap-2 text-xs text-[#000000]">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Syncing meal plan with cloud database...</span>
        </div>
      )}

      {!userProfile && (
        <div className="mb-5 flex flex-col gap-2 rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-3 text-xs text-[#000000] sm:flex-row sm:items-center sm:justify-between">
          <span>
            Using default targets because health onboarding isn&apos;t complete yet.
          </span>
          <Link href="/onboarding" className="font-semibold underline">
            Complete onboarding →
          </Link>
        </div>
      )}

      {!plan && !loadingCloud ? (
        <GlassCard className="py-14 text-center">
          <p className="text-sm font-semibold text-[#000000]">No cloud meal plan yet</p>
          <p className="mt-1 text-xs text-[#000000]">
            Click &ldquo;Generate Meal Plan&rdquo; to create and save your personalized plan.
          </p>
        </GlassCard>
      ) : (
        <Tabs defaultValue="schedule" className="space-y-5">
          <TabsList>
            <TabsTrigger value="schedule">Weekly Schedule</TabsTrigger>
            <TabsTrigger value="groceries">
              <ShoppingBasket className="mr-1.5 h-3.5 w-3.5" />
              Grocery List ({groceries.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="schedule" className="space-y-5">
            {/* Weekly selector strip */}
            <GlassCard className="p-2.5 sm:p-3" animate={false}>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
                {dayKeys.map((dk) => {
                  const active = dk === activeDateKey;
                  const dMeals = plan?.meals.filter((m) => m.dateKey === dk) ?? [];
                  const dCal = dMeals.reduce((s, m) => s + m.nutrition.calories, 0);
                  const dPro = dMeals.reduce((s, m) => s + m.nutrition.protein, 0);
                  const doneCount = dMeals.filter((m) => m.loggedMealId || m.isPrepared).length;

                  return (
                    <button
                      key={dk}
                      type="button"
                      onClick={() => setSelectedDateKey(dk)}
                      className={cn(
                        "rounded-2xl p-2.5 text-left transition-all cursor-pointer",
                        active
                          ? "bg-[#000000] text-[#FFFFFF] "
                          : "bg-[#FFFFFF] text-[#000000] hover:bg-[#FFFFFF]"
                      )}
                    >
                      <p className="text-[11px] font-semibold">{formatLocalDateHeading(dk)}</p>
                      <p
                        className={cn(
                          "mt-1 text-xs font-medium tabular-nums",
                          active ? "text-[#FFFFFF]" : "text-[#000000]"
                        )}
                      >
                        {roundForDisplay(dCal, 0)} kcal
                      </p>
                      <p
                        className={cn(
                          "text-[10px] tabular-nums",
                          active ? "text-[#FFFFFF]" : "text-[#000000]"
                        )}
                      >
                        {roundForDisplay(dPro, 0)}g P · {doneCount}/{dMeals.length}
                      </p>
                    </button>
                  );
                })}
              </div>
            </GlassCard>

            {/* Daily planned nutrition summary */}
            <GlassCard className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6" animate={false}>
              <div className="flex flex-wrap gap-6 text-xs tabular-nums">
                <div>
                  <span className="text-[#000000]">Planned Calories</span>
                  <p className="mt-0.5 text-lg font-semibold text-[#000000]">
                    {formatNumber(Math.round(dayTotals.calories))}{" "}
                    <span className="text-xs font-normal text-[#000000]">
                      / {formatNumber(state.goals.calories)} kcal
                    </span>
                  </p>
                </div>
                <div>
                  <span className="text-[#000000]">Protein</span>
                  <p className="mt-0.5 text-lg font-semibold text-[#000000]">
                    {roundForDisplay(dayTotals.protein, 0)}g
                  </p>
                </div>
                <div>
                  <span className="text-[#000000]">Carbs</span>
                  <p className="mt-0.5 text-lg font-semibold text-[#000000]">
                    {roundForDisplay(dayTotals.carbs, 0)}g
                  </p>
                </div>
                <div>
                  <span className="text-[#000000]">Fat</span>
                  <p className="mt-0.5 text-lg font-semibold text-[#000000]">
                    {roundForDisplay(dayTotals.fat, 0)}g
                  </p>
                </div>
              </div>
              <Badge variant="outline" className="tabular-nums">
                Est. ₹{dayTotals.cost} / day (indicative)
              </Badge>
            </GlassCard>

            {/* Daily planned meal cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {mealsForDay.map((meal) => {
                const recipe = recipeMap.get(meal.recipeId);
                const logged = Boolean(meal.loggedMealId);
                const busy = busyMealIds.has(meal.id);

                return (
                  <GlassCard
                    key={meal.id}
                    hover
                    animate={false}
                    className="flex flex-col overflow-hidden p-0"
                  >
                    <div className="relative h-36 w-full bg-[#FFFFFF]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={meal.thumbnail}
                        alt={meal.title}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute left-3 top-3 flex gap-1.5">
                        <Badge variant="subtle" className="capitalize ">
                          {meal.mealType}
                        </Badge>
                        {logged && (
                          <Badge variant="forest">
                            <Check className="h-3 w-3" />
                            Logged
                          </Badge>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRemoveMeal(meal.id)}
                        className="absolute right-3 top-3 rounded-full bg-[#FFFFFF] p-1.5 text-[#000000]  hover:text-[#000000] disabled:opacity-100 cursor-pointer"
                        aria-label={`Remove ${meal.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-[15px] font-semibold text-[#000000]">{meal.title}</h3>
                          <span className="shrink-0 text-xs text-[#000000] tabular-nums">
                            est. ₹{meal.nutrition.estimatedCostInr}
                          </span>
                        </div>
                        <p className="mt-1 flex items-center gap-2 text-[11.5px] text-[#000000] tabular-nums">
                          <strong className="text-[#000000]">
                            {roundForDisplay(meal.nutrition.calories, 0)} kcal
                          </strong>{" "}
                          · P {roundForDisplay(meal.nutrition.protein, 1)}g · C{" "}
                          {roundForDisplay(meal.nutrition.carbohydrates, 1)}g · F{" "}
                          {roundForDisplay(meal.nutrition.fat, 1)}g
                          {recipe && (
                            <span className="inline-flex items-center gap-1">
                              · <Clock className="h-3 w-3" />
                              {recipe.prepMinutes + recipe.cookMinutes}m
                            </span>
                          )}
                        </p>

                        <div className="mt-3 flex items-center gap-2">
                          <span className="text-[11px] font-medium text-[#000000]">Portion:</span>
                          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#000000] bg-[#FFFFFF] px-2 py-0.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleAdjustServings(meal.id, -0.25)}
                              className="p-0.5 text-[#000000] disabled:opacity-100 cursor-pointer"
                              aria-label="Decrease portion"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="text-xs font-semibold tabular-nums text-[#000000]">
                              {meal.servings}×
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleAdjustServings(meal.id, 0.25)}
                              className="p-0.5 text-[#000000] disabled:opacity-100 cursor-pointer"
                              aria-label="Increase portion"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#000000]/[0.07] pt-3">
                        <RecipeDetailDialog meal={meal} />
                        <SwapMealDialog
                          meal={meal}
                          profile={userProfile}
                          onSwap={(r, n) => void handleSwapMeal(meal.id, r, n)}
                        />
                        <Button
                          variant={meal.isPrepared ? "secondary" : "ghost"}
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleTogglePrepared(meal.id)}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {meal.isPrepared ? "Prepared" : "Prep"}
                        </Button>
                        <Button
                          size="sm"
                          variant={logged ? "secondary" : "default"}
                          disabled={logged || busy}
                          onClick={() => void handleLogPlannedMeal(meal)}
                          className="ml-auto"
                        >
                          {busy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : logged ? (
                            "Logged to Diary"
                          ) : (
                            "Log Meal"
                          )}
                        </Button>
                      </div>
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="groceries">
            <GroceryListPanel
              items={groceries}
              onTogglePurchased={(id) => void handleToggleGroceryPurchased(id)}
              onAddCustom={(name, qty, unit) => void handleAddCustomGrocery(name, qty, unit)}
              onRemove={(id) => void handleRemoveGrocery(id)}
            />
          </TabsContent>
        </Tabs>
      )}
    </AppShell>
  );
}
