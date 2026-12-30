import type { AllowedActionType } from "./types";

export const ALLOWED_ACTION_TYPES: readonly AllowedActionType[] = [
  "log_water",
  "create_habit",
  "complete_habit_checkin",
  "dismiss_recommendation",
] as const;

export function isAllowedActionType(type: string): type is AllowedActionType {
  return (ALLOWED_ACTION_TYPES as readonly string[]).includes(type);
}
