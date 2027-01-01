"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Droplets, Search, Sparkles } from "lucide-react";
import { NAV_ITEMS } from "@/components/layout/nav-config";
import { useWellness } from "@/features/wellness/wellness-provider";
import { useToast } from "./toast-provider";

/**
 * Linear-style ⌘K / Ctrl+K command palette for instant navigation
 * and one-keystroke quick actions.
 */
export function CommandPalette() {
  const router = useRouter();
  const { addWater } = useWellness();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        setQuery("");
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const quickActions = useMemo(
    () => [
      {
        id: "act-w250",
        label: "Log +250 ml Water",
        sub: "Quick glass hydration check-in",
        icon: Droplets,
        run: () => {
          addWater(250, "Command Glass");
          showToast("Added 250 ml water");
        },
      },
      {
        id: "act-w500",
        label: "Log +500 ml Water",
        sub: "Bottle hydration check-in",
        icon: Droplets,
        run: () => {
          addWater(500, "Command Bottle");
          showToast("Added 500 ml water");
        },
      },
      {
        id: "act-coach",
        label: "Ask AI Health Coach",
        sub: "Open live Groq coach",
        icon: Sparkles,
        run: () => router.push("/coach"),
      },
    ],
    [addWater, showToast, router]
  );

  const filteredRoutes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q)
    );
  }, [query]);

  const filteredActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return quickActions;
    return quickActions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q)
    );
  }, [query, quickActions]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="absolute inset-0 bg-[#000000]/40"
            onClick={() => setOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -8 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#000000] bg-[#FFFFFF]"
          >
            <div className="flex items-center gap-2.5 border-b border-[#000000] px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-[#000000]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a page or run an action..."
                className="w-full bg-[#FFFFFF] text-sm text-[#000000] placeholder:text-[#000000] focus:outline-none"
              />
              <kbd className="rounded border border-[#000000] px-1.5 py-0.5 font-mono text-[10px] text-[#000000]">
                ESC
              </kbd>
            </div>

            <div className="max-h-[360px] overflow-y-auto p-2">
              {filteredActions.length > 0 && (
                <div className="mb-2">
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#000000]">
                    Quick Actions
                  </p>
                  {filteredActions.map((act) => {
                    const Icon = act.icon;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => {
                          act.run();
                          setOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-[10px] px-2.5 py-2 text-left text-xs text-[#000000] transition-colors hover:bg-[#000000] hover:text-[#FFFFFF] cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-3.5 w-3.5" />
                          <span className="font-medium">{act.label}</span>
                        </span>
                        <span className="text-[10px]">{act.sub}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div>
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#000000]">
                  Navigation
                </p>
                {filteredRoutes.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        router.push(item.href);
                        setOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-[10px] px-2.5 py-2 text-left text-xs text-[#000000] transition-colors hover:bg-[#000000] hover:text-[#FFFFFF] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-3.5 w-3.5" />
                        <span className="font-medium">{item.label}</span>
                      </span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  );
                })}
                {filteredRoutes.length === 0 && filteredActions.length === 0 && (
                  <p className="px-3 py-6 text-center text-xs text-[#000000]">
                    No matching pages or actions.
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
