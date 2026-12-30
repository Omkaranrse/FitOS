"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck, X } from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWellness } from "@/features/wellness/wellness-provider";
import type { ActionProposalRecord } from "@/lib/assistant/types";

export function AssistantActionsPanel({ onChanged }: { onChanged?: () => void }) {
  const { sessionUser } = useWellness();
  const [actions, setActions] = useState<ActionProposalRecord[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadActions = useCallback(async () => {
    if (!sessionUser) return;
    const res = await fetch("/api/assistant/actions?status=pending");
    if (!res.ok) return;
    const data = (await res.json()) as { actions: ActionProposalRecord[] };
    setActions(data.actions ?? []);
  }, [sessionUser]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadActions();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadActions]);

  const handleDecision = async (id: string, decision: "approve" | "cancel") => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/assistant/actions/${id}/${decision}`, {
        method: "POST",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? `Could not ${decision} action.`);
        return;
      }
      await loadActions();
      onChanged?.();
    } catch {
      setError("Network error while updating action.");
    } finally {
      setBusyId(null);
    }
  };

  if (!sessionUser || actions.length === 0) return null;

  return (
    <GlassCard className="lg:col-span-12 bg-[#FFFFFF] from-white ">
      <SectionHeader
        title="Actions Awaiting Your Approval"
        subtitle="AI never modifies records automatically — confirm to execute safely"
        action={<ShieldCheck className="h-4 w-4 text-[#000000]" />}
      />

      {error && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#FFFFFF] bg-[#FFFFFF] px-3 py-2 text-xs text-[#000000]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        {actions.map((action) => {
          const busy = busyId === action.id;
          return (
            <div
              key={action.id}
              className="flex flex-col justify-between rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#000000]">{action.title}</p>
                  <Badge variant="sand">Pending</Badge>
                </div>
                <p className="mt-1 text-[11px] text-[#000000]">{action.reason}</p>
                {action.expectedChange && (
                  <p className="mt-1 text-[10.5px] text-[#000000]">
                    Change: {action.expectedChange}
                  </p>
                )}
              </div>

              <div className="mt-3 flex items-center gap-2">
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleDecision(action.id, "approve")}
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Confirm
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void handleDecision(action.id, "cancel")}
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}
