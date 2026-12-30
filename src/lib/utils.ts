import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

export function formatDecimal(value: number, digits = 1): string {
  return value.toFixed(digits);
}

export function formatMlToLiters(ml: number): string {
  if (ml >= 1000) {
    return `${(ml / 1000).toFixed(ml % 100 === 0 ? 1 : 2)} L`;
  }
  return `${Math.round(ml)} ml`;
}

export function formatWeight(kg: number, unit: "metric" | "imperial"): string {
  if (unit === "imperial") {
    return `${(kg * 2.20462).toFixed(1)} lb`;
  }
  return `${kg.toFixed(1)} kg`;
}

export function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function generateId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
}
