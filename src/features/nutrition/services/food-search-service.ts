import type { UserHealthProfile } from "../../profile/types";
import type {
  DietaryTag,
  FoodCategoryId,
  FoodRecord,
  PreferenceConflict,
} from "../types/nutrition-types";
import { normalizeText } from "./nutrition-calculator";

export interface FoodSearchOptions {
  query?: string;
  category?: FoodCategoryId | "all";
  dietaryFilter?: "all" | "vegetarian" | "vegan" | "non_vegetarian" | "high_protein" | "gluten_free";
  profile?: UserHealthProfile | null;
  favoriteFoodIds?: string[];
  recentFoodIds?: string[];
}

export interface FoodSearchResult {
  food: FoodRecord;
  score: number;
  conflicts: PreferenceConflict[];
  isDisliked: boolean;
  isFavorite: boolean;
  isRecent: boolean;
}

/**
 * Lightweight Levenshtein distance for gentle typo tolerance on short tokens.
 */
function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

function matchesDietaryFilter(
  food: FoodRecord,
  filter: FoodSearchOptions["dietaryFilter"]
): boolean {
  if (!filter || filter === "all") return true;
  return food.dietaryTags.includes(filter as DietaryTag);
}

/**
 * Evaluates non-blocking preference conflicts against the user's health profile.
 * Never infers allergies from dietary preferences and never blocks logging.
 */
export function evaluateFoodConflicts(
  food: FoodRecord,
  profile: UserHealthProfile | null | undefined
): { conflicts: PreferenceConflict[]; isDisliked: boolean } {
  if (!profile) return { conflicts: [], isDisliked: false };

  const conflicts: PreferenceConflict[] = [];
  const foodPref = profile.dietary.foodPreference;
  const eggsPref = profile.dietary.eggsPreference;

  // 1. Food preference warnings
  if (foodPref === "vegan" && !food.dietaryTags.includes("vegan")) {
    conflicts.push({
      kind: "preference",
      severity: "caution",
      message: "Conflicts with your vegan preference.",
    });
  } else if (
    foodPref === "vegetarian" &&
    (food.dietaryTags.includes("non_vegetarian") ||
      (food.dietaryTags.includes("eggetarian") && eggsPref === "no_eggs"))
  ) {
    conflicts.push({
      kind: "preference",
      severity: "caution",
      message: "Conflicts with your vegetarian preference.",
    });
  }

  // 2. Egg exclusion warning
  if (
    eggsPref === "no_eggs" &&
    (food.allergens.some((a) => normalizeText(a).includes("egg")) ||
      food.dietaryTags.includes("eggetarian"))
  ) {
    if (!conflicts.some((c) => c.kind === "preference")) {
      conflicts.push({
        kind: "eggs",
        severity: "caution",
        message: "Contains eggs (excluded in your profile).",
      });
    }
  }

  // 3. Explicit user-declared allergen warnings
  for (const userAllergen of profile.dietary.allergies) {
    const normAllergen = normalizeText(userAllergen);
    if (!normAllergen) continue;
    const matched = food.allergens.some((a) => {
      const na = normalizeText(a);
      return na.includes(normAllergen) || normAllergen.includes(na);
    });
    if (matched) {
      conflicts.push({
        kind: "allergen",
        severity: "warning",
        message: `Allergen alert: matches "${userAllergen}".`,
      });
    }
  }

  // 4. Disliked foods check
  const searchSpace = normalizeText(`${food.name} ${food.aliases.join(" ")}`);
  const isDisliked = profile.dietary.dislikedFoods.some((disliked) => {
    const nd = normalizeText(disliked);
    return nd.length >= 2 && searchSpace.includes(nd);
  });
  if (isDisliked) {
    conflicts.push({
      kind: "disliked",
      severity: "caution",
      message: "Matches a disliked food in your profile.",
    });
  }

  return { conflicts, isDisliked };
}

function scoreFoodMatch(food: FoodRecord, normalizedQuery: string): number {
  if (!normalizedQuery) return 10;

  const name = food.normalizedName;
  const aliases = food.aliases.map(normalizeText);
  const cuisine = normalizeText(food.cuisine);
  const desc = normalizeText(food.description);

  if (name === normalizedQuery) return 120;
  if (aliases.includes(normalizedQuery)) return 110;
  if (name.startsWith(normalizedQuery)) return 95;
  if (aliases.some((a) => a.startsWith(normalizedQuery))) return 85;
  if (name.includes(normalizedQuery)) return 75;
  if (aliases.some((a) => a.includes(normalizedQuery))) return 65;

  // Token-level match & mild typo tolerance (for words >= 4 chars)
  const queryTokens = normalizedQuery.split(" ").filter(Boolean);
  const nameTokens = [...name.split(" "), ...aliases.flatMap((a) => a.split(" "))];

  let tokenScore = 0;
  for (const qt of queryTokens) {
    if (nameTokens.some((nt) => nt.startsWith(qt))) {
      tokenScore += 28;
    } else if (qt.length >= 4 && nameTokens.some((nt) => Math.abs(nt.length - qt.length) <= 1 && editDistance(qt, nt) <= 1)) {
      tokenScore += 18;
    } else if (cuisine.includes(qt) || desc.includes(qt)) {
      tokenScore += 10;
    } else {
      return 0; // Require every query token to match something
    }
  }

  return tokenScore;
}

export function searchFoods(
  foods: FoodRecord[],
  options: FoodSearchOptions = {}
): FoodSearchResult[] {
  const {
    query = "",
    category = "all",
    dietaryFilter = "all",
    profile = null,
    favoriteFoodIds = [],
    recentFoodIds = [],
  } = options;

  const normQuery = normalizeText(query);
  const favSet = new Set(favoriteFoodIds);
  const recentSet = new Set(recentFoodIds);
  const preferredCuisines = (profile?.dietary.cuisinePreferences ?? []).map(normalizeText);

  const results: FoodSearchResult[] = [];

  for (const food of foods) {
    if (category !== "all" && food.category !== category) continue;
    if (!matchesDietaryFilter(food, dietaryFilter)) continue;

    const baseScore = scoreFoodMatch(food, normQuery);
    if (normQuery && baseScore === 0) continue;

    const { conflicts, isDisliked } = evaluateFoodConflicts(food, profile);
    const isFavorite = favSet.has(food.id);
    const isRecent = recentSet.has(food.id);

    let score = baseScore;
    if (isFavorite) score += 16;
    if (isRecent) score += 10;
    if (food.isCustom) score += 6;
    if (preferredCuisines.includes(normalizeText(food.cuisine))) score += 8;
    if (isDisliked) score -= 24;
    if (conflicts.some((c) => c.kind === "preference" || c.kind === "eggs")) score -= 20;
    if (conflicts.some((c) => c.kind === "allergen")) score -= 30;

    results.push({ food, score, conflicts, isDisliked, isFavorite, isRecent });
  }

  return results.sort((a, b) => b.score - a.score || a.food.name.localeCompare(b.food.name));
}
