import { STATIC_FOOD_CATALOG } from "../data/food-catalog";
import { foodRecordSchema } from "../schemas/nutrition-schemas";
import type { FoodRecord, FoodSearchPreferences } from "../types/nutrition-types";

const CUSTOM_FOODS_KEY = "fitos-custom-foods-v1";
const FOOD_PREFS_KEY = "fitos-food-prefs-v1";
const MAX_RECENT_SEARCHES = 8;

interface StoredCustomFoodsEnvelope {
  schemaVersion: 1;
  foods: FoodRecord[];
}

export interface FoodRepository {
  getCatalogFoods(): FoodRecord[];
  loadCustomFoods(): FoodRecord[];
  saveCustomFoods(foods: FoodRecord[]): void;
  getAllFoods(customFoods?: FoodRecord[]): FoodRecord[];
  loadPreferences(): FoodSearchPreferences;
  savePreferences(prefs: FoodSearchPreferences): void;
  clearCustomData(): void;
}

const DEFAULT_PREFS: FoodSearchPreferences = {
  recentSearches: [],
  favoriteFoodIds: [],
};

export const localFoodRepository: FoodRepository = {
  getCatalogFoods() {
    return STATIC_FOOD_CATALOG;
  },

  loadCustomFoods() {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(CUSTOM_FOODS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as StoredCustomFoodsEnvelope;
      if (parsed?.schemaVersion !== 1 || !Array.isArray(parsed.foods)) return [];
      return parsed.foods.filter((item) => foodRecordSchema.safeParse(item).success);
    } catch {
      return [];
    }
  },

  saveCustomFoods(foods) {
    if (typeof window === "undefined") return;
    try {
      const payload: StoredCustomFoodsEnvelope = { schemaVersion: 1, foods };
      window.localStorage.setItem(CUSTOM_FOODS_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  },

  getAllFoods(customFoods) {
    const custom = customFoods ?? this.loadCustomFoods();
    return [...custom, ...STATIC_FOOD_CATALOG];
  },

  loadPreferences() {
    if (typeof window === "undefined") return DEFAULT_PREFS;
    try {
      const raw = window.localStorage.getItem(FOOD_PREFS_KEY);
      if (!raw) return DEFAULT_PREFS;
      const parsed = JSON.parse(raw) as Partial<FoodSearchPreferences>;
      return {
        recentSearches: Array.isArray(parsed.recentSearches)
          ? parsed.recentSearches.filter((s): s is string => typeof s === "string").slice(0, MAX_RECENT_SEARCHES)
          : [],
        favoriteFoodIds: Array.isArray(parsed.favoriteFoodIds)
          ? parsed.favoriteFoodIds.filter((s): s is string => typeof s === "string")
          : [],
      };
    } catch {
      return DEFAULT_PREFS;
    }
  },

  savePreferences(prefs) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        FOOD_PREFS_KEY,
        JSON.stringify({
          recentSearches: prefs.recentSearches.slice(0, MAX_RECENT_SEARCHES),
          favoriteFoodIds: prefs.favoriteFoodIds,
        })
      );
    } catch {
      // Ignore
    }
  },

  clearCustomData() {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(CUSTOM_FOODS_KEY);
      window.localStorage.removeItem(FOOD_PREFS_KEY);
    } catch {
      // Ignore
    }
  },
};

export function addRecentSearch(
  prefs: FoodSearchPreferences,
  query: string
): FoodSearchPreferences {
  const trimmed = query.trim();
  if (trimmed.length < 2) return prefs;
  const deduped = [
    trimmed,
    ...prefs.recentSearches.filter((s) => s.toLowerCase() !== trimmed.toLowerCase()),
  ].slice(0, MAX_RECENT_SEARCHES);
  return { ...prefs, recentSearches: deduped };
}

export function toggleFavoriteFood(
  prefs: FoodSearchPreferences,
  foodId: string
): FoodSearchPreferences {
  const exists = prefs.favoriteFoodIds.includes(foodId);
  const next = exists
    ? prefs.favoriteFoodIds.filter((id) => id !== foodId)
    : [foodId, ...prefs.favoriteFoodIds];
  return { ...prefs, favoriteFoodIds: next };
}
