import {
  Activity,
  Bell,
  CalendarCheck,
  CalendarDays,
  CheckSquare,
  Droplets,
  Flame,
  LayoutGrid,
  LineChart,
  Moon,
  Scale,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  group: "core" | "insights";
  description: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Overview",
    href: "/",
    icon: LayoutGrid,
    group: "core",
    description: "Daily snapshot & readiness",
  },
  {
    label: "Nutrition",
    href: "/nutrition",
    icon: Flame,
    group: "core",
    description: "Calories, macros & meal log",
  },
  {
    label: "Daily Plan",
    href: "/daily-plan",
    icon: CalendarCheck,
    group: "core",
    description: "Unified priorities & schedule",
  },
  {
    label: "Meal Planner",
    href: "/meal-planner",
    icon: CalendarDays,
    group: "core",
    description: "Weekly menu & prep guide",
  },
  {
    label: "Water",
    href: "/water",
    icon: Droplets,
    group: "core",
    description: "Hydration tracking & log",
  },
  {
    label: "Weight & Body",
    href: "/body",
    icon: Scale,
    group: "core",
    description: "Weight trends & composition",
  },
  {
    label: "Activity",
    href: "/activity",
    icon: Activity,
    group: "core",
    description: "Steps, movement & workouts",
  },
  {
    label: "Sleep",
    href: "/sleep",
    icon: Moon,
    group: "core",
    description: "Stages, score & regularity",
  },
  {
    label: "Habits",
    href: "/habits",
    icon: CheckSquare,
    group: "core",
    description: "Daily check-ins & streaks",
  },
  {
    label: "Goals",
    href: "/goals",
    icon: Target,
    group: "core",
    description: "Personal targets & milestones",
  },
  {
    label: "AI Coach",
    href: "/coach",
    icon: Sparkles,
    group: "insights",
    description: "Live Groq-powered health coach",
  },
  {
    label: "Progress",
    href: "/progress",
    icon: TrendingUp,
    group: "insights",
    description: "Streaks & weekly trends",
  },
  {
    label: "Predictions",
    href: "/predictions",
    icon: LineChart,
    group: "insights",
    description: "Forecasts & what-if scenarios",
  },
  {
    label: "Notifications",
    href: "/notifications",
    icon: Bell,
    group: "insights",
    description: "Proactive alerts & approvals",
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    group: "insights",
    description: "Goals, units & preferences",
  },
];
