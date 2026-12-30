import type { DailyIntelligenceSummary } from "../intelligence/types";
import type {
  DailyActionItem,
  GoalCategory,
  HabitMetrics,
  HabitRecord,
} from "./types";

function categoryDestination(category: GoalCategory): DailyActionItem["destination"] {
  switch (category) {
    case "nutrition":
    case "protein":
      return "/nutrition";
    case "hydration":
      return "/water";
    case "weight":
      return "/body";
    case "activity":
    case "workout":
      return "/activity";
    case "sleep":
      return "/sleep";
    default:
      return "/habits";
  }
}

/**
 * Combines today's scheduled active habits + Milestone 8.2 next-best actions
 * into a focused, deduplicated list capped at 5 items.
 * Respects rest days and never marks an action completed without real evidence.
 */
export function buildDailyActionPlan(params: {
  habits: HabitRecord[];
  habitMetrics: HabitMetrics[];
  summary: DailyIntelligenceSummary;
  maxItems?: number;
}): DailyActionItem[] {
  const { habits, habitMetrics, summary, maxItems = 5 } = params;
  const items: DailyActionItem[] = [];
  const usedTitles = new Set<string>();

  const metricMap = new Map(habitMetrics.map((m) => [m.habitId, m]));

  // 1. Scheduled active habits for today first
  for (const habit of habits) {
    if (habit.status !== "active") continue;
    const metric = metricMap.get(habit.id);
    if (!metric || !metric.isScheduledToday) continue; // Respect rest days
    if (items.length >= maxItems) break;

    const normalized = habit.title.trim().toLowerCase();
    usedTitles.add(normalized);

    items.push({
      id: `action-habit-${habit.id}`,
      title: habit.title,
      subtitle:
        metric.currentStreak > 0
          ? `${metric.currentStreak}-day streak · ${metric.todayStatus.replace("_", " ")}`
          : habit.description || "Daily habit check-in",
      category: habit.category,
      source: "habit",
      destination: "/habits",
      completed: metric.todayStatus === "completed",
      status: metric.todayStatus,
      habitId: habit.id,
    });
  }

  // 2. Fill remaining slots with Milestone 8.2 next-best actions
  for (const insight of summary.nextBestActions) {
    if (items.length >= maxItems) break;
    const normalized = insight.title.trim().toLowerCase();
    if (usedTitles.has(normalized)) continue;
    usedTitles.add(normalized);

    const dest =
      insight.destination === "/progress"
        ? categoryDestination(insight.category === "consistency" ? "wellness" : insight.category)
        : insight.destination;

    items.push({
      id: `action-intel-${insight.id}`,
      title: insight.title,
      subtitle: insight.recommendedAction ?? insight.factualSummary,
      category: insight.category,
      source: "intelligence",
      destination: dest,
      completed: false,
      status: "pending",
    });
  }

  return items.slice(0, maxItems);
}
