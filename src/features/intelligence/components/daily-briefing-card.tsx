"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWellness } from "@/features/wellness/wellness-provider";
import { DEMO_DAILY_INTELLIGENCE } from "@/lib/demo-fallback";
import type {
  AIInsightExplanation,
  DailyIntelligenceSummary,
} from "@/lib/intelligence/types";

interface DailyApiPayload {
  summary: DailyIntelligenceSummary;
  aiExplanation: AIInsightExplanation | null;
  cached: boolean;
  error?: string;
}

export function DailyBriefingCard() {
  const { state, sessionUser, todayDateKey } = useWellness();
  const [summary, setSummary] = useState<DailyIntelligenceSummary | null>(null);
  const [aiExplanation, setAiExplanation] = useState<AIInsightExplanation | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDaily = useCallback(async () => {
    if (!sessionUser) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/intelligence/daily?dateKey=${encodeURIComponent(todayDateKey)}`
      );
      const data = (await res.json().catch(() => ({}))) as DailyApiPayload;
      if (!res.ok || !data.summary) {
        setSummary(DEMO_DAILY_INTELLIGENCE);
        setAiExplanation(null);
        setError("Backend unavailable — showing demo preview briefing.");
        return;
      }
      setSummary(data.summary);
      setAiExplanation(data.aiExplanation);
    } catch {
      setSummary(DEMO_DAILY_INTELLIGENCE);
      setAiExplanation(null);
      setError("Network error — showing demo preview briefing.");
    } finally {
      setLoading(false);
    }
  }, [sessionUser, todayDateKey]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (!sessionUser) {
        setSummary(null);
        setAiExplanation(null);
        return;
      }
      void loadDaily();
    }, 0);
    return () => window.clearTimeout(id);
  }, [sessionUser, loadDaily]);

  const handleGenerateBriefing = async () => {
    if (!sessionUser || generating) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/intelligence/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dateKey: todayDateKey, forceRefresh: true }),
      });
      const data = (await res.json().catch(() => ({}))) as DailyApiPayload;
      if (!res.ok || !data.summary) {
        setError(data.error ?? "Could not generate AI briefing.");
        return;
      }
      setSummary(data.summary);
      setAiExplanation(data.aiExplanation);
    } catch {
      setError("Unable to reach the briefing service.");
    } finally {
      setGenerating(false);
    }
  };

  // Guest mode keeps local mock preview without calling authenticated endpoints
  if (!sessionUser) {
    return (
      <GlassCard
        hover
        delay={0.18}
        className="lg:col-span-4 flex flex-col justify-between bg-[#FFFFFF] from-white "
      >
        <div>
          <SectionHeader
            title="Daily Health Briefing"
            subtitle="Local preview · Sign in for cloud insights"
            action={
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#000000] text-[#FFFFFF]">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
            }
          />

          <div className="mt-4 space-y-2.5">
            {state.insights.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#000000]">{item.title}</p>
                  <Badge variant={item.trend === "up" ? "default" : "sand"} className="shrink-0">
                    {item.metric}
                  </Badge>
                </div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#000000]">
                  {item.summary}
                </p>
              </div>
            ))}
          </div>
        </div>

        <Link
          href="/login"
          className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#000000] px-4 py-2.5 text-xs font-medium text-[#FFFFFF] transition-all hover:bg-[#000000]"
        >
          Sign in for personalized briefing
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </GlassCard>
    );
  }

  return (
    <GlassCard
      hover
      delay={0.18}
      className="lg:col-span-4 flex flex-col justify-between bg-[#FFFFFF] from-white "
    >
      <div>
        <SectionHeader
          title="Daily Health Briefing"
          subtitle={
            aiExplanation?.source === "groq"
              ? `Explained by Groq (${aiExplanation.model ?? "live"})`
              : "Deterministic snapshot · zero-cost read"
          }
          action={
            <Button
              variant="outline"
              size="icon-sm"
              disabled={generating || loading}
              onClick={() => void handleGenerateBriefing()}
              title="Generate or refresh AI briefing"
              aria-label="Generate AI briefing"
            >
              {generating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
            </Button>
          }
        />

        {loading && !summary && (
          <div className="mt-6 flex items-center justify-center gap-2 py-8 text-xs text-[#000000]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Analyzing today&apos;s logs...</span>
          </div>
        )}

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#FFFFFF] bg-[#FFFFFF] p-2.5 text-[11px] text-[#000000]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {summary && (
          <div className="mt-3 space-y-3">
            {aiExplanation ? (
              <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
                <p className="text-[11.5px] leading-relaxed text-[#000000]">
                  {aiExplanation.overview}
                </p>
                {aiExplanation.source === "deterministic-fallback" && aiExplanation.fallbackReason && (
                  <p className="mt-1.5 text-[10px] text-[#000000]">
                    Showing deterministic summary ({aiExplanation.fallbackReason}).
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3">
                <p className="text-[11.5px] leading-relaxed text-[#000000]">
                  Click refresh to generate an AI-explained briefing grounded in your exact logs, or
                  review your deterministic focus actions below.
                </p>
              </div>
            )}

            {summary.wins.length > 0 && (
              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#000000]">
                  Your Wins
                </p>
                {summary.wins.slice(0, 2).map((win) => (
                  <div key={win} className="flex items-start gap-1.5 text-[11px] text-[#000000]">
                    <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#000000]" />
                    <span>{win}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#000000]">
                Next Best Actions
              </p>
              {summary.nextBestActions.slice(0, 3).map((action) => (
                <Link
                  key={action.id}
                  href={action.destination}
                  className="block rounded-2xl border border-[#000000] bg-[#FFFFFF] p-2.5 transition-colors hover:bg-[#FFFFFF]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#000000]">{action.title}</p>
                    <Badge
                      variant={
                        action.priority === "high"
                          ? "sand"
                          : action.priority === "medium"
                          ? "default"
                          : "subtle"
                      }
                      className="shrink-0 capitalize"
                    >
                      {action.priority}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[#000000]">
                    {action.recommendedAction ?? action.factualSummary}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <Link
          href="/progress"
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#000000] transition-colors hover:bg-[#FFFFFF]"
        >
          Weekly Report
        </Link>
        <Link
          href="/coach"
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#000000] px-3 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#000000]"
        >
          Ask Coach
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </GlassCard>
  );
}
