export const COACH_MAX_MESSAGE_LENGTH = 2000;
export const COACH_MAX_TITLE_LENGTH = 80;

export const MEDICAL_DISCLAIMER =
  "FitOS Coach provides general wellness education based on your logged data and is not a substitute for professional medical advice, diagnosis, or treatment.";

/**
 * Strips control characters and enforces safe maximum message length before
 * sending untrusted user input to the LLM provider.
 */
export function sanitizeUserMessage(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, COACH_MAX_MESSAGE_LENGTH);
}

export function deriveConversationTitle(firstMessage: string): string {
  const cleaned = sanitizeUserMessage(firstMessage).replace(/\s+/g, " ");
  if (cleaned.length <= 48) return cleaned || "New conversation";
  return `${cleaned.slice(0, 45).trim()}...`;
}
