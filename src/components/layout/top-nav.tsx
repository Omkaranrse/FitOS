"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Calendar,
  CheckCheck,
  Database,
  LogIn,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  User,
} from "lucide-react";
import { SyncStatusBadge } from "@/components/shared/sync-status-badge";
import { NAV_ITEMS } from "./nav-config";
import { useWellness } from "@/features/wellness/wellness-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function TopNav({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const router = useRouter();
  const {
    state,
    sessionUser,
    allFoods,
    todaysMealLogs,
    unreadNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    resetMockData,
    logoutAndClearState,
  } = useWellness();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const formattedDate = useMemo(() => {
    const now = new Date();
    return now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const routes = NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.description.toLowerCase().includes(q)
    ).map((item) => ({
      id: `route-${item.href}`,
      label: item.label,
      sub: item.description,
      href: item.href,
      kind: "Page" as const,
    }));
    const loggedMeals = todaysMealLogs
      .filter((m) => m.foodNameSnapshot.toLowerCase().includes(q) || m.mealType.toLowerCase().includes(q))
      .map((m) => ({
        id: `meal-${m.id}`,
        label: m.foodNameSnapshot,
        sub: `${Math.round(m.calories)} kcal · ${m.mealType} (logged)`,
        href: "/nutrition",
        kind: "Logged" as const,
      }));
    const catalogMatches = allFoods
      .filter((f) => f.normalizedName.includes(q) || f.aliases.some((a) => a.toLowerCase().includes(q)))
      .slice(0, 3)
      .map((f) => ({
        id: `food-${f.id}`,
        label: f.name,
        sub: `${Math.round(f.caloriesPer100g)} kcal / 100${f.servingUnit === "ml" ? "ml" : "g"}`,
        href: "/nutrition",
        kind: "Food" as const,
      }));
    return [...routes, ...loggedMeals, ...catalogMatches].slice(0, 6);
  }, [searchQuery, todaysMealLogs, allFoods]);

  const initials = state.profile.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-[#000000]/[0.06] bg-[#FFFFFF] ">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile toggle + date */}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={onOpenMobileMenu}
            className="lg:hidden rounded-xl"
            aria-label="Open menu"
          >
            <Menu className="h-4.5 w-4.5" />
          </Button>
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-[#000000] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-medium text-[#000000] ">
            <Calendar className="h-3.5 w-3.5 text-[#000000]" />
            <span>{formattedDate}</span>
          </div>
          <span className="text-xs font-semibold tracking-[0.12em] text-[#000000] sm:hidden">
            FITOS
          </span>
        </div>

        {/* Center/Right: Search + Notifications + Profile */}
        <div className="flex flex-1 items-center justify-end gap-2 sm:gap-3">
          {/* Search input with live dropdown */}
          <div className="relative hidden md:block w-full max-w-[290px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#000000]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
              placeholder="Search metrics, meals, pages..."
              className="h-9.5 w-full rounded-full border border-[#000000] bg-[#FFFFFF] pl-9 pr-4 text-xs text-[#000000] placeholder:text-[#000000] transition-all focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#000000]"
            />
            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 left-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-[#000000] bg-[#FFFFFF] p-1.5 ">
                {searchResults.length === 0 ? (
                  <p className="px-3 py-3 text-center text-xs text-[#000000]">
                    No matches for &ldquo;{searchQuery}&rdquo;
                  </p>
                ) : (
                  searchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onMouseDown={() => {
                        router.push(res.href);
                        setSearchQuery("");
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors hover:bg-[#FFFFFF]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-[#000000]">
                          {res.label}
                        </p>
                        <p className="truncate text-[11px] text-[#000000]">{res.sub}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#000000]/[0.06] px-2 py-0.5 text-[10px] font-medium text-[#000000]">
                        {res.kind}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Subtle sync status pill */}
          <SyncStatusBadge />

          {/* Notifications dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="relative h-9.5 w-9.5 rounded-full border-[#000000] bg-[#FFFFFF]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4 text-[#000000]" />
                {unreadNotifications > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#000000] ring-2 ring-white" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[320px] p-2">
              <div className="flex items-center justify-between px-2.5 py-1.5">
                <DropdownMenuLabel className="p-0 text-xs font-semibold text-[#000000]">
                  Notifications
                </DropdownMenuLabel>
                {unreadNotifications > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-[#000000] hover:bg-[#FFFFFF]"
                  >
                    <CheckCheck className="h-3 w-3" />
                    Mark all read
                  </button>
                )}
              </div>
              <DropdownMenuSeparator />
              <div className="max-h-72 space-y-1 overflow-y-auto py-1">
                {state.notifications.map((notif) => (
                  <DropdownMenuItem
                    key={notif.id}
                    onClick={() => markNotificationRead(notif.id)}
                    className={cn(
                      "flex flex-col items-start gap-1 rounded-xl p-2.5",
                      !notif.read && "bg-[#FFFFFF]"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#000000]">{notif.title}</span>
                      <span className="shrink-0 text-[10px] text-[#000000]">{notif.time}</span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#000000]">
                      {notif.description}
                    </p>
                  </DropdownMenuItem>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Profile dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2.5 rounded-full border border-[#000000] bg-[#FFFFFF] p-1 pr-3 text-left transition-colors hover:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#000000] cursor-pointer"
                aria-label="Open profile menu"
              >
                <Avatar className="h-7.5 w-7.5">
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <div className="hidden sm:block leading-tight">
                  <p className="text-xs font-semibold text-[#000000]">{state.profile.name}</p>
                  <p className="text-[10px] text-[#000000]">{state.profile.roleLabel}</p>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <p className="text-xs font-semibold text-[#000000]">{state.profile.name}</p>
                <p className="text-[11px] text-[#000000]">{state.profile.email}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/migrate">
                  <Database className="h-4 w-4 text-[#000000]" />
                  Data Migration
                </Link>
              </DropdownMenuItem>
              {sessionUser ? (
                <DropdownMenuItem onClick={() => void logoutAndClearState()}>
                  <LogOut className="h-4 w-4 text-[#000000]" />
                  Sign Out
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem asChild>
                  <Link href="/login">
                    <LogIn className="h-4 w-4 text-[#000000]" />
                    Account Sign In
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild>
                <Link href="/onboarding">
                  <Sparkles className="h-4 w-4 text-[#000000]" />
                  Health Onboarding
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings">
                  <User className="h-4 w-4 text-[#000000]" />
                  Profile & Goals
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/coach">
                  <Sparkles className="h-4 w-4 text-[#000000]" />
                  AI Wellness Coach
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings">
                  <Settings className="h-4 w-4 text-[#000000]" />
                  Preferences
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/migrate">
                  <Database className="h-4 w-4 text-[#000000]" />
                  Data Migration
                </Link>
              </DropdownMenuItem>
              {sessionUser ? (
                <DropdownMenuItem onClick={() => void logoutAndClearState()}>
                  <LogOut className="h-4 w-4 text-[#000000]" />
                  Sign Out
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem asChild>
                  <Link href="/login">
                    <LogIn className="h-4 w-4 text-[#000000]" />
                    Account Sign In
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={resetMockData}
                className="text-[#000000] focus:bg-[#000000]"
              >
                <RotateCcw className="h-4 w-4" />
                Reset mock data
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
