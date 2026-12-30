export type AllowedActionType =
  | "log_water"
  | "create_habit"
  | "complete_habit_checkin"
  | "dismiss_recommendation";

export type ActionProposalStatus =
  | "pending"
  | "approved"
  | "executed"
  | "cancelled"
  | "failed";

export type NotificationType =
  | "daily_briefing"
  | "proactive_insight"
  | "habit_reminder"
  | "goal_milestone"
  | "action_approval";

export interface ProactiveTrigger {
  key: string;
  category:
    | "nutrition"
    | "hydration"
    | "habits"
    | "activity"
    | "recovery"
    | "goals";
  title: string;
  explanation: string;
  evidence: string[];
  priority: "low" | "medium" | "high";
  confidence: "low" | "moderate" | "higher";
  suggestedAction: string;
  destination: string;
  expiresAtIso: string;
  proposedAction?: {
    actionKey: string;
    actionType: AllowedActionType;
    title: string;
    reason: string;
    expectedChange: string;
    payload: Record<string, unknown>;
  };
}

export interface ActionProposalRecord {
  id: string;
  actionKey: string;
  actionType: AllowedActionType;
  title: string;
  reason: string;
  expectedChange: string;
  payload: Record<string, unknown>;
  status: ActionProposalStatus;
  executionError: string | null;
  executedAt: string | null;
  createdAt: string;
}

export interface AppNotificationRecord {
  id: string;
  notificationKey: string;
  type: NotificationType;
  title: string;
  body: string;
  priority: "low" | "medium" | "high";
  destination: string;
  isRead: boolean;
  isDismissed: boolean;
  expiresAt: string | null;
  createdAt: string;
}

export interface AssistantBriefing {
  dateKey: string;
  headline: string;
  summary: string;
  priorities: string[];
  triggers: ProactiveTrigger[];
  pendingActionsCount: number;
  unreadNotificationsCount: number;
  generatedAt: string;
}
