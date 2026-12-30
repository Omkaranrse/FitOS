export const ALLOWED_PREFERENCE_KEYS = [
  "coaching_tone",
  "behavioral_personalization_enabled",
  "preferred_workout_types",
  "preferred_cuisines",
  "food_dislikes",
  "budget_preference",
  "routine_notes",
] as const;

export type AllowedPreferenceKey = (typeof ALLOWED_PREFERENCE_KEYS)[number];

export function isAllowedPreferenceKey(key: string): key is AllowedPreferenceKey {
  return (ALLOWED_PREFERENCE_KEYS as readonly string[]).includes(key);
}

export function sanitizePreferenceString(input: string, maxLen = 120): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}
