import { z } from "zod";
import type { AllowedActionType } from "./types";

export const logWaterPayloadSchema = z.object({
  amountMl: z.number().int().min(50).max(2000),
  label: z.string().trim().min(1).max(60).default("Assistant Glass"),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const createHabitPayloadSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(300).optional(),
  category: z.enum([
    "weight",
    "nutrition",
    "protein",
    "hydration",
    "activity",
    "workout",
    "sleep",
    "wellness",
  ]),
  frequency: z.enum(["daily", "weekdays", "weekly_target", "custom"]).default("daily"),
  startDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const completeHabitCheckInPayloadSchema = z.object({
  habitId: z.string().uuid(),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["completed", "skipped"]).default("completed"),
});

export const dismissRecommendationPayloadSchema = z.object({
  recommendationKey: z.string().trim().min(1).max(120),
});

export function validateActionPayload(
  actionType: AllowedActionType,
  payload: unknown
):
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; error: string } {
  switch (actionType) {
    case "log_water": {
      const p = logWaterPayloadSchema.safeParse(payload);
      return p.success
        ? { ok: true, data: p.data }
        : { ok: false, error: "Invalid hydration action payload." };
    }
    case "create_habit": {
      const p = createHabitPayloadSchema.safeParse(payload);
      return p.success
        ? { ok: true, data: p.data }
        : { ok: false, error: "Invalid habit creation payload." };
    }
    case "complete_habit_checkin": {
      const p = completeHabitCheckInPayloadSchema.safeParse(payload);
      return p.success
        ? { ok: true, data: p.data }
        : { ok: false, error: "Invalid habit check-in payload." };
    }
    case "dismiss_recommendation": {
      const p = dismissRecommendationPayloadSchema.safeParse(payload);
      return p.success
        ? { ok: true, data: p.data }
        : { ok: false, error: "Invalid recommendation dismissal payload." };
    }
    default:
      return { ok: false, error: "Unsupported action type." };
  }
}
