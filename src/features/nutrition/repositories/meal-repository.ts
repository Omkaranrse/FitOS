import { mealLogEntrySchema } from "../schemas/nutrition-schemas";
import type { MealLogEntry } from "../types/nutrition-types";

const MEAL_LOGS_KEY = "fitos-meal-logs-v1";

interface StoredMealLogsEnvelope {
  schemaVersion: 1;
  entries: MealLogEntry[];
}

export interface MealRepository {
  loadEntries(): MealLogEntry[];
  saveEntries(entries: MealLogEntry[]): void;
  clearEntries(): void;
}

export const localMealRepository: MealRepository = {
  loadEntries() {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(MEAL_LOGS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as StoredMealLogsEnvelope;
      if (parsed?.schemaVersion !== 1 || !Array.isArray(parsed.entries)) return [];
      return parsed.entries.filter((entry) => mealLogEntrySchema.safeParse(entry).success);
    } catch {
      return [];
    }
  },

  saveEntries(entries) {
    if (typeof window === "undefined") return;
    try {
      const payload: StoredMealLogsEnvelope = { schemaVersion: 1, entries };
      window.localStorage.setItem(MEAL_LOGS_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  },

  clearEntries() {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(MEAL_LOGS_KEY);
    } catch {
      // Ignore
    }
  },
};
