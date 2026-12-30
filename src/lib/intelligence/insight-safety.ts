export const INTELLIGENCE_DISCLAIMER =
  "Insights are deterministic summaries of your logged FitOS data and general wellness guidance, not medical advice or diagnosis.";

const BLOCKED_MEDICAL_PATTERNS = [
  /\bdiagnos(e|ed|is|ing)\b/i,
  /\bprescrib(e|ed|ing|tion)\b/i,
  /\bmedication\b/i,
  /\bstarv(e|ation|ing)\b/i,
  /\bcure\b/i,
];

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function roundInt(value: number): number {
  return Math.round(value);
}

/**
 * Returns percentage change only when previous value is meaningful (> 0).
 * Never emits misleading Infinity / NaN percentages from zero baselines.
 */
export function safePctChange(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous <= 0) return null;
  return round1(((current - previous) / previous) * 100);
}

export function safeCompletionPct(actual: number, target: number | null): number | null {
  if (target === null || target <= 0) return null;
  return Math.max(0, roundInt((actual / target) * 100));
}

/**
 * Filters unsafe medical or shaming language from AI-generated narrative text.
 */
export function isSafeNarrativeText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return !BLOCKED_MEDICAL_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function sanitizeNarrativeText(text: string, fallback: string): string {
  const cleaned = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  if (!cleaned || !isSafeNarrativeText(cleaned)) return fallback;
  return cleaned;
}
