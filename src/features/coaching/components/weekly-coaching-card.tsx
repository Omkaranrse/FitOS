"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RefreshCw } from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { useWellness } from "@/features/wellness/wellness-provider";
import type { WeeklyCoachingReview } from "@/lib/coaching/types";

export function WeeklyCoachingCard() {
  const { sessionUser, todayDateKey } = useWellness();
  const [review, setReview] = useState<WeeklyCoachingReview | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadReview = useCallback(async () => {
    if (!sessionUser) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/coaching/weekly?weekEndKey=${encodeURIComponent(todayDateKey)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { review: WeeklyCoachingReview };
        setReview(data.review);
      }
    } finally {
      setLoading(false);
    }
  }, [sessionUser, todayDateKey]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadReview();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadReview]);

  const handleAISummary = async () => {
    if (!sessionUser || refreshing) return;
    setRefreshing(true);
    try {
      const res = await fetch("/api/coaching/weekly", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekEndKey: todayDateKey }),
      });
      if (res.ok) {
        const data = (await res.json()) as { review: WeeklyCoachingReview };
        setReview(data.review);
      }
    } finally {
      setRefreshing(false);
    }
  };

  if (!sessionUser) return null;

  return (
    <GlassCard className="lg:col-span-12">
      <SectionHeader
        title="Weekly Habit & Goal Coaching Review"
        subtitle={
          review?.aiSource === "groq"
            ? `Summarized by Groq (${review.aiModel ?? "live"})`
            : "Deterministic adherence review · click refresh for Groq summary"
        }
        action={
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/habits">Manage Habits</Link>
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={refreshing || loading}
              onClick={() => void handleAISummary()}
              aria-label="Generate coaching summary"
            >
              {refreshing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        }
      />

      {review && (
        <div className="mt-4 space-y-4">
          <p className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3.5 text-sm leading-relaxed text-[#000000]">
            {review.summaryText}
          </p>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
              <p className="text-[11px] text-[#000000]">Habit Adherence</p>
              <p className="mt-1 text-lg font-semibold text-[#000000] tabular-nums">
                {review.overallAdherencePct !== null ? `${review.overallAdherencePct}%` : "N/A"}
              </p>
            </div>
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
              <p className="text-[11px] text-[#000000]">Check-Ins Done</p>
              <p className="mt-1 text-lg font-semibold text-[#000000] tabular-nums">
                {review.totalCompletedCheckIns}/{review.totalScheduledDays}
              </p>
            </div>
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
              <p className="text-[11px] text-[#000000]">Active Goals</p>
              <p className="mt-1 text-lg font-semibold text-[#000000] tabular-nums">
                {review.goalsActive} ({review.goalsCompleted} done)
              </p>
            </div>
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
              <p className="text-[11px] text-[#000000]">Most Consistent</p>
              <p className="mt-1 truncate text-sm font-semibold text-[#000000]">
                {review.mostConsistentHabit ? review.mostConsistentHabit.title : "Need more logs"}
              </p>
            </div>
          </div>
        </div>
      )}
    </GlassCard>
  );
}
