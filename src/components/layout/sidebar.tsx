"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Leaf, X } from "lucide-react";
import { NAV_ITEMS } from "./nav-config";
import { cn } from "@/lib/utils";
import { useWellness } from "@/features/wellness/wellness-provider";

function BrandMark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 group">
      <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#000000] text-[#FFFFFF] transition-transform duration-200 group-hover:scale-[1.03]">
        <Leaf className="h-4.5 w-4.5 stroke-[2]" />
      </div>
      <div className="leading-none">
        <span className="block text-[15px] font-semibold tracking-[0.08em] text-[#000000]">
          FITOS
        </span>
        <span className="mt-0.5 block text-[10px] font-medium tracking-[0.12em] uppercase text-[#000000]">
          Wellness OS
        </span>
      </div>
    </Link>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { readinessScore, state } = useWellness();

  const coreItems = NAV_ITEMS.filter((i) => i.group === "core");
  const insightItems = NAV_ITEMS.filter((i) => i.group === "insights");

  const renderGroup = (title: string, items: typeof NAV_ITEMS) => (
    <div className="space-y-1">
      <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#000000]">
        {title}
      </p>
      {items.map((item) => {
        const isActive =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[13.5px] font-medium transition-colors duration-200",
              isActive
                ? "text-[#FFFFFF]"
                : "text-[#000000] hover:bg-[#FFFFFF] hover:text-[#000000]"
            )}
          >
            {isActive && (
              <motion.span
                layoutId={onNavigate ? "sidebar-active-mobile" : "sidebar-active-desktop"}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-2xl bg-[#000000] "
              />
            )}
            <Icon
              className={cn(
                "h-4.5 w-4.5 shrink-0",
                isActive ? "text-[#FFFFFF]" : "text-[#000000]"
              )}
              strokeWidth={isActive ? 2.1 : 1.75}
            />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pt-6 pb-5">
        <BrandMark />
        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            className="rounded-full p-1.5 text-[#000000] hover:bg-[#000000]/[0.06] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3.5 pb-4" aria-label="Main navigation">
        {renderGroup("Daily Rhythm", coreItems)}
        {renderGroup("Intelligence", insightItems)}
      </nav>

      {/* Subtle readiness footer card */}
      <div className="p-3.5 pt-2">
        <Link
          href="/progress"
          onClick={onNavigate}
          className="block rounded-[20px] border border-[#000000] bg-[#FFFFFF] via-white p-3.5 transition-all hover:"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#000000]">
              Readiness
            </span>
            <span className="rounded-full bg-[#000000] px-2 py-0.5 text-[10px] font-semibold text-[#000000] tabular-nums">
              {state.streakDays}d streak
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold tracking-tight text-[#000000] tabular-nums">
              {readinessScore}
            </span>
            <span className="text-[11px] text-[#000000]">
              {readinessScore >= 82 ? "Optimal balance" : "Steady pace"}
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#000000]">
            <motion.div
              className="h-full rounded-full bg-[#000000]"
              initial={{ width: 0 }}
              animate={{ width: `${readinessScore}%` }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </Link>
      </div>
    </div>
  );
}

export function Sidebar({
  mobileOpen,
  onMobileClose,
}: {
  mobileOpen: boolean;
  onMobileClose: () => void;
}) {
  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="glass-sidebar sticky top-0 hidden h-screen w-[252px] shrink-0 lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onMobileClose}
              className="absolute inset-0 bg-[#000000] "
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="glass-sidebar relative h-full w-[272px] max-w-[82vw] shadow-none"
            >
              <SidebarContent onNavigate={onMobileClose} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
