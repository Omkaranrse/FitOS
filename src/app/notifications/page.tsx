"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  Check,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWellness } from "@/features/wellness/wellness-provider";
import { AssistantActionsPanel } from "@/features/assistant/components/assistant-actions-panel";
import { DemoFallbackBanner } from "@/components/shared/demo-fallback-banner";
import { DEMO_NOTIFICATIONS } from "@/lib/demo-fallback";
import type { AppNotificationRecord } from "@/lib/assistant/types";

export default function NotificationsPage() {
  const { sessionUser } = useWellness();
  const [notifications, setNotifications] = useState<AppNotificationRecord[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [loading, setLoading] = useState(false);
  const [usingDemo, setUsingDemo] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!sessionUser) return;
    setLoading(true);
    setUsingDemo(false);
    try {
      const res = await fetch("/api/assistant/notifications");
      if (res.ok) {
        const data = (await res.json()) as { notifications: AppNotificationRecord[] };
        setNotifications(data.notifications ?? []);
      } else {
        setNotifications(DEMO_NOTIFICATIONS);
        setUsingDemo(true);
      }
    } catch {
      setNotifications(DEMO_NOTIFICATIONS);
      setUsingDemo(true);
    } finally {
      setLoading(false);
    }
  }, [sessionUser]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadNotifications();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadNotifications]);

  const handleSync = async () => {
    if (!sessionUser || syncing) return;
    setSyncing(true);
    try {
      await fetch("/api/assistant/notifications", { method: "POST" });
      await loadNotifications();
    } finally {
      setSyncing(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    const res = await fetch(`/api/assistant/notifications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isRead: true }),
    });
    if (res.ok) await loadNotifications();
  };

  const handleDismiss = async (id: string) => {
    const res = await fetch(`/api/assistant/notifications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDismissed: true }),
    });
    if (res.ok) await loadNotifications();
  };

  const visible =
    filter === "unread" ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
            Notifications &amp; Approvals
          </h1>
          <p className="mt-1 text-sm text-[#000000]">
            Proactive in-app nudges and assistant proposals grounded in your real logs.
          </p>
        </div>
        {sessionUser && (
          <Button variant="outline" size="sm" disabled={syncing} onClick={() => void handleSync()}>
            {syncing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Refresh Proactive Checks
          </Button>
        )}
      </div>

      {usingDemo && <DemoFallbackBanner />}

      {!sessionUser ? (
        <GlassCard className="py-10 text-center">
          <p className="text-sm font-semibold text-[#000000]">
            Sign in to view personalized notifications
          </p>
          <p className="mt-1 text-xs text-[#000000]">
            Proactive alerts and action approvals are scoped strictly to your authenticated account.
          </p>
          <Button asChild className="mt-4">
            <Link href="/login">Sign In</Link>
          </Button>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <AssistantActionsPanel onChanged={() => void loadNotifications()} />

          <div className="lg:col-span-12 flex items-center gap-2">
            <Button
              size="sm"
              variant={filter === "all" ? "default" : "outline"}
              onClick={() => setFilter("all")}
            >
              All ({notifications.length})
            </Button>
            <Button
              size="sm"
              variant={filter === "unread" ? "default" : "outline"}
              onClick={() => setFilter("unread")}
            >
              Unread ({notifications.filter((n) => !n.isRead).length})
            </Button>
          </div>

          {loading && notifications.length === 0 ? (
            <GlassCard className="lg:col-span-12 flex items-center justify-center py-12 text-xs text-[#000000]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading notifications...
            </GlassCard>
          ) : visible.length === 0 ? (
            <GlassCard className="lg:col-span-12 py-10 text-center">
              <Bell className="mx-auto h-6 w-6 text-[#000000]" />
              <p className="mt-2 text-sm font-semibold text-[#000000]">All caught up</p>
              <p className="mt-1 text-xs text-[#000000]">
                Click &ldquo;Refresh Proactive Checks&rdquo; to evaluate today&apos;s health signals.
              </p>
            </GlassCard>
          ) : (
            <div className="lg:col-span-12 space-y-3">
              {visible.map((n) => (
                <GlassCard key={n.id} className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#000000]">{n.title}</p>
                        {!n.isRead && <Badge variant="default">New</Badge>}
                        <Badge variant="subtle" className="capitalize">
                          {n.priority}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#000000]">{n.body}</p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <Button asChild size="sm" variant="outline">
                        <Link href={n.destination}>
                          Open
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </Button>
                      {!n.isRead && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleMarkRead(n.id)}
                          aria-label="Mark as read"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void handleDismiss(n.id)}
                        aria-label="Dismiss notification"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#000000]" />
                      </Button>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
