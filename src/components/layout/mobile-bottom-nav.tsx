"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  CheckSquare,
  Flame,
  LayoutGrid,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { label: "Home", href: "/", icon: LayoutGrid },
  { label: "Nutrition", href: "/nutrition", icon: Flame },
  { label: "Plan", href: "/daily-plan", icon: CalendarCheck },
  { label: "Habits", href: "/habits", icon: CheckSquare },
  { label: "Coach", href: "/coach", icon: Sparkles },
];

/**
 * Sticky thumb-zone bottom tab bar for mobile/tablet (< lg).
 * Strictly #000000 / #FFFFFF with crisp active inversion.
 */
export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#000000] bg-[#FFFFFF] lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-5">
        {TABS.map((tab) => {
          const isActive =
            tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors",
                isActive
                  ? "bg-[#000000] text-[#FFFFFF]"
                  : "bg-[#FFFFFF] text-[#000000]"
              )}
            >
              <Icon className="h-4.5 w-4.5" strokeWidth={isActive ? 2.2 : 1.75} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
