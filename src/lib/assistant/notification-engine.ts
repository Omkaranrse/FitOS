import type { NotificationType, ProactiveTrigger } from "./types";

export interface NotificationDraft {
  notificationKey: string;
  type: NotificationType;
  title: string;
  body: string;
  priority: "low" | "medium" | "high";
  destination: string;
  expiresAtIso: string;
}

export function buildNotificationsFromTriggers(
  dateKey: string,
  triggers: ProactiveTrigger[]
): NotificationDraft[] {
  const drafts: NotificationDraft[] = [];

  for (const t of triggers) {
    const type: NotificationType = t.proposedAction
      ? "action_approval"
      : t.category === "habits"
      ? "habit_reminder"
      : t.category === "goals"
      ? "goal_milestone"
      : "proactive_insight";

    drafts.push({
      notificationKey: `notif-${t.key}`,
      type,
      title: t.title,
      body: t.explanation,
      priority: t.priority,
      destination: t.destination,
      expiresAtIso: t.expiresAtIso,
    });
  }

  if (drafts.length === 0) {
    drafts.push({
      notificationKey: `notif-briefing-${dateKey}`,
      type: "daily_briefing",
      title: "Daily assistant briefing ready",
      body: "Your FitOS Daily Plan is ready with no urgent alerts right now.",
      priority: "low",
      destination: "/daily-plan",
      expiresAtIso: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    });
  }

  return drafts;
}
