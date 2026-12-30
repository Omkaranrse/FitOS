import type {
  CoachingTone,
  EffectivePreferences,
  PersonalizationPreferenceItem,
} from "./types";

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string" && v.trim().length > 0);
}

/**
 * Resolves effective personalization preferences where explicit user-saved
 * memories always override inferred patterns and disabled behavioral memory
 * excludes all inferred items cleanly.
 */
export function resolveEffectivePreferences(params: {
  items: PersonalizationPreferenceItem[];
  profileFallbacks?: {
    cuisinePreferences?: string[];
    dislikedFoods?: string[];
    foodBudget?: string;
  } | null;
}): EffectivePreferences {
  const { items, profileFallbacks } = params;

  const toggleItem = items.find((i) => i.key === "behavioral_personalization_enabled");
  const behavioralPersonalizationEnabled =
    toggleItem && typeof toggleItem.value === "boolean" ? toggleItem.value : true;

  const usable = items.filter(
    (i) => i.enabled && (i.isExplicit || behavioralPersonalizationEnabled)
  );

  // Explicit always takes precedence over inferred for the same key
  const pick = (key: string): PersonalizationPreferenceItem | undefined => {
    const matches = usable.filter((i) => i.key === key);
    return matches.find((i) => i.isExplicit) ?? matches[0];
  };

  const rawTone = pick("coaching_tone")?.value;
  const coachingTone: CoachingTone =
    rawTone === "direct" || rawTone === "encouraging" || rawTone === "calm"
      ? rawTone
      : "calm";

  const workoutTypes = asStringArray(pick("preferred_workout_types")?.value);
  const cuisines = asStringArray(pick("preferred_cuisines")?.value);
  const dislikes = asStringArray(pick("food_dislikes")?.value);
  const budgetVal = pick("budget_preference")?.value;
  const routineVal = pick("routine_notes")?.value;

  return {
    coachingTone,
    behavioralPersonalizationEnabled,
    preferredWorkoutTypes: workoutTypes,
    preferredCuisines:
      cuisines.length > 0 ? cuisines : profileFallbacks?.cuisinePreferences ?? [],
    foodDislikes:
      dislikes.length > 0 ? dislikes : profileFallbacks?.dislikedFoods ?? [],
    budgetPreference:
      typeof budgetVal === "string" && budgetVal.trim()
        ? budgetVal
        : profileFallbacks?.foodBudget ?? null,
    routineNotes: typeof routineVal === "string" && routineVal.trim() ? routineVal : null,
    items,
  };
}
