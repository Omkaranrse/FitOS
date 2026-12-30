"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Loader2,
  Menu,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useWellness } from "@/features/wellness/wellness-provider";
import { MEDICAL_DISCLAIMER } from "@/lib/ai/safety/health-safety";
import { cn } from "@/lib/utils";

const STARTERS = [
  "How am I doing today?",
  "Analyze my nutrition this week.",
  "Am I meeting my protein target?",
  "Help me plan tomorrow's meals.",
  "How is my weight progressing?",
  "What should I improve this week?",
];

interface ConversationSummary {
  id: string;
  title: string;
  updatedAt: string;
  _count?: { messages: number };
}

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export default function CoachPage() {
  const { sessionUser, todayDateKey, readinessScore } = useWellness();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiReason, setAiReason] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [dynamicStarters, setDynamicStarters] = useState<string[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadConversations = useCallback(async () => {
    if (!sessionUser) return;
    setLoadingList(true);
    try {
      const res = await fetch("/api/coach/conversations");
      const data = (await res.json().catch(() => ({}))) as {
        conversations?: ConversationSummary[];
        aiStatus?: { configured: boolean; reason?: string };
      };
      if (res.ok) {
        setConversations(data.conversations ?? []);
        if (data.aiStatus) {
          setAiConfigured(data.aiStatus.configured);
          setAiReason(data.aiStatus.reason ?? null);
        }
      }
    } finally {
      setLoadingList(false);
    }
  }, [sessionUser]);

  const loadMessages = useCallback(async (conversationId: string) => {
    setError(null);
    const res = await fetch(`/api/coach/conversations/${conversationId}`);
    if (!res.ok) {
      setError("Failed to load conversation history.");
      return;
    }
    const data = (await res.json()) as {
      conversation: { messages: ChatMessageItem[] };
    };
    setMessages(data.conversation.messages ?? []);
    setActiveId(conversationId);
    setDrawerOpen(false);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (!sessionUser) {
        setConversations([]);
        setActiveId(null);
        setMessages([]);
        setDynamicStarters([]);
        return;
      }
      void loadConversations();
      void fetch(`/api/intelligence/daily?dateKey=${encodeURIComponent(todayDateKey)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { summary?: { topInsights?: Array<{ title: string }> } } | null) => {
          const prompts = (data?.summary?.topInsights ?? [])
            .slice(0, 3)
            .map((i) => `Explain this insight: ${i.title}`);
          setDynamicStarters(prompts);
        })
        .catch(() => {});
    }, 0);
    return () => window.clearTimeout(id);
  }, [sessionUser, loadConversations, todayDateKey]);

  const handleNewConversation = async () => {
    if (!sessionUser) return;
    setError(null);
    const res = await fetch("/api/coach/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New conversation" }),
    });
    if (!res.ok) {
      setError("Could not start a new conversation.");
      return;
    }
    const data = (await res.json()) as { conversation: ConversationSummary };
    setConversations((prev) => [data.conversation, ...prev]);
    setActiveId(data.conversation.id);
    setMessages([]);
    setDrawerOpen(false);
  };

  const handleDeleteConversation = async (id: string) => {
    const res = await fetch(`/api/coach/conversations/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
      setMessages([]);
    }
  };

  const handleSend = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending || !sessionUser) return;
    setError(null);
    setSending(true);

    try {
      let convId = activeId;
      if (!convId) {
        const createRes = await fetch("/api/coach/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: text.slice(0, 48) }),
        });
        if (!createRes.ok) throw new Error("Unable to create conversation.");
        const created = (await createRes.json()) as { conversation: ConversationSummary };
        convId = created.conversation.id;
        setActiveId(convId);
        setConversations((prev) => [created.conversation, ...prev]);
      }

      const res = await fetch(`/api/coach/conversations/${convId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text, dateKey: todayDateKey }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        userMessage?: ChatMessageItem;
        assistantMessage?: ChatMessageItem;
      };

      if (!res.ok || !data.userMessage || !data.assistantMessage) {
        setError(data.error ?? "AI coach could not generate a response right now.");
        return;
      }

      setMessages((prev) => [...prev, data.userMessage!, data.assistantMessage!]);
      setInput("");
      void loadConversations();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  const SidebarList = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#000000]/[0.07] p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#000000] text-[#FFFFFF]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#000000]">FitOS Coach</p>
            <p className="text-[10px] text-[#000000]">Context-aware assistant</p>
          </div>
        </div>
        <button
          type="button"
          className="lg:hidden rounded-full p-1 text-[#000000]"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close history"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-3">
        <Button
          size="sm"
          className="w-full"
          disabled={!sessionUser}
          onClick={() => void handleNewConversation()}
        >
          <Plus className="h-3.5 w-3.5" />
          New Conversation
        </Button>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-3">
        {loadingList && (
          <p className="px-2 py-3 text-xs text-[#000000]">Loading history...</p>
        )}
        {!loadingList && conversations.length === 0 && (
          <p className="px-2 py-4 text-center text-xs text-[#000000]">
            {sessionUser ? "No conversations yet." : "Sign in to save chat history."}
          </p>
        )}
        {conversations.map((conv) => (
          <div
            key={conv.id}
            className={cn(
              "group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors",
              activeId === conv.id
                ? "bg-[#000000] text-[#FFFFFF]"
                : "text-[#000000] hover:bg-[#FFFFFF]"
            )}
          >
            <button
              type="button"
              onClick={() => void loadMessages(conv.id)}
              className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-100" />
              <span className="truncate">{conv.title}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteConversation(conv.id)}
              className={cn(
                "rounded p-1 opacity-100 hover:opacity-100 cursor-pointer",
                activeId === conv.id ? "hover:bg-[#FFFFFF]" : "hover:bg-[#000000]"
              )}
              aria-label={`Delete ${conv.title}`}
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <AppShell>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-[#000000]">
            AI Health Coach
          </h1>
          <p className="text-xs text-[#000000]">{MEDICAL_DISCLAIMER}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/daily-plan">Daily Plan</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/habits">Habits</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/goals">Goals</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/predictions">Predictions</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/notifications">Notifications</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/">Daily Briefing</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/progress">Weekly Report</Link>
          </Button>
          <Badge variant="default">Readiness {readinessScore}</Badge>
          <Button
            variant="outline"
            size="icon-sm"
            className="lg:hidden"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open conversations"
          >
            <Menu className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {!sessionUser && (
        <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-3 text-xs text-[#000000] sm:flex-row sm:items-center sm:justify-between">
          <span>
            Sign in to chat with the server-side AI coach grounded in your real PostgreSQL health records.
          </span>
          <Button asChild size="sm">
            <Link href="/login">Sign In</Link>
          </Button>
        </div>
      )}

      {sessionUser && aiConfigured === false && (
        <div className="mb-4 flex items-start gap-2 rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-3 text-xs text-[#000000]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Live AI provider not configured</p>
            <p className="mt-0.5">
              {aiReason ?? "Set GROQ_API_KEY and GROQ_MODEL in .env.local."} FitOS never fabricates mock AI replies in authenticated mode.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Desktop left sidebar */}
        <GlassCard className="hidden lg:block lg:col-span-3 h-[600px] p-0 overflow-hidden" animate={false}>
          {SidebarList}
        </GlassCard>

        {/* Mobile history drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-[#000000] "
              onClick={() => setDrawerOpen(false)}
            />
            <div className="glass-sidebar relative h-full w-72 max-w-[82vw] shadow-none">
              {SidebarList}
            </div>
          </div>
        )}

        {/* Main chat area */}
        <GlassCard className="lg:col-span-9 flex h-[600px] flex-col p-0 overflow-hidden" animate={false}>
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFFFFF] text-[#000000]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-[#000000]">
                  Ask about your health data
                </h2>
                <p className="mt-1 max-w-md text-xs text-[#000000]">
                  When configured, FitOS Coach reads your real profile, meals, hydration, weight,
                  activity, sleep, and active meal plan strictly scoped to your account.
                </p>
                <div className="mt-5 flex max-w-xl flex-wrap justify-center gap-2">
                  {[...dynamicStarters, ...STARTERS].slice(0, 6).map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={!sessionUser || sending}
                      onClick={() => void handleSend(s)}
                      className="rounded-full border border-[#000000] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#000000] transition-colors hover:bg-[#FFFFFF] disabled:opacity-100 cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex max-w-[86%] flex-col",
                    msg.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                  )}
                >
                  <div
                    className={cn(
                      "whitespace-pre-wrap rounded-2xl px-4 py-3 text-[13px] leading-relaxed",
                      msg.role === "user"
                        ? "bg-[#000000] text-[#FFFFFF]"
                        : "border border-[#000000] bg-[#FFFFFF] text-[#000000]"
                    )}
                  >
                    {msg.content}
                  </div>
                </motion.div>
              ))
            )}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-[#000000]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Thinking using your FitOS context...</span>
              </div>
            )}
          </div>

          {error && (
            <div className="mx-5 mb-2 flex items-center gap-2 rounded-xl border border-[#FFFFFF] bg-[#FFFFFF] px-3 py-2 text-xs text-[#000000]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="border-t border-[#000000]/[0.07] bg-[#FFFFFF] p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend(input);
              }}
              className="flex items-end gap-2"
            >
              <textarea
                rows={1}
                value={input}
                disabled={!sessionUser || sending}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend(input);
                  }
                }}
                placeholder={
                  sessionUser
                    ? "Ask about today's protein, calories, meal plan, or sleep..."
                    : "Sign in to chat with FitOS Coach..."
                }
                className="max-h-32 flex-1 resize-none rounded-2xl border border-[#000000] bg-[#FFFFFF] px-4 py-2.5 text-sm text-[#000000] placeholder:text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#000000] disabled:opacity-100"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!sessionUser || sending || !input.trim()}
                aria-label="Send message"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
          </div>
        </GlassCard>
      </div>
    </AppShell>
  );
}
