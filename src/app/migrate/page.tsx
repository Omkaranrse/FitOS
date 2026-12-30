"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  buildMigrationPayloadFromRaw,
  type LocalSnapshotPreview,
  type MigrationReport,
} from "@/features/migration/migration-schemas";
import { getLocalDateKey } from "@/features/nutrition/services/nutrition-calculator";

function safeParseJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export default function MigratePage() {
  const { data: session, status } = useSession();
  const [snapshot, setSnapshot] = useState<LocalSnapshotPreview | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<MigrationReport | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const todayKey = getLocalDateKey();
      const profile = safeParseJson("fitos-user-health-profile-v1");
      const customFoodsEnv = safeParseJson<{ foods?: unknown[] }>("fitos-custom-foods-v1");
      const foodPrefs = safeParseJson("fitos-food-prefs-v1");
      const mealLogsEnv = safeParseJson<{ entries?: unknown[] }>("fitos-meal-logs-v1");
      const wellness = safeParseJson<{
        waterLogs?: Array<{ id: string; amountMl: number; label: string }>;
        weightHistory?: unknown[];
        workouts?: Array<{
          id: string;
          title: string;
          type: string;
          durationMin: number;
          caloriesBurned: number;
          intensity: string;
        }>;
        sleepHistory?: unknown[];
      }>("fitos-wellness-state-v1");

      // Reuse stable migration key per browser to keep retries strictly idempotent
      let migrationKey = window.localStorage.getItem("fitos-migration-key-v1");
      if (!migrationKey) {
        migrationKey = `mig-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        window.localStorage.setItem("fitos-migration-key-v1", migrationKey);
      }

      const preview = buildMigrationPayloadFromRaw(
        {
          profile,
          customFoods: customFoodsEnv?.foods ?? [],
          foodPreferences: foodPrefs,
          mealLogs: mealLogsEnv?.entries ?? [],
          weightLogs: wellness?.weightHistory ?? [],
          hydrationLogs: (wellness?.waterLogs ?? []).map((w) => ({
            id: w.id,
            dateKey: todayKey,
            amountMl: w.amountMl,
            label: w.label,
          })),
          workoutLogs: (wellness?.workouts ?? []).map((wo) => ({
            id: wo.id,
            dateKey: todayKey,
            title: wo.title,
            type: wo.type,
            durationMin: wo.durationMin,
            caloriesBurned: wo.caloriesBurned,
            intensity: wo.intensity,
          })),
          sleepLogs: wellness?.sleepHistory ?? [],
        },
        migrationKey
      );

      setSnapshot(preview);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const handleDownloadBackup = () => {
    if (!snapshot) return;
    const blob = new Blob([JSON.stringify(snapshot.payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fitos-local-backup-${getLocalDateKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleRunMigration = async () => {
    if (!snapshot) return;
    setRunning(true);
    setError(null);

    try {
      const res = await fetch("/api/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(snapshot.payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        report?: MigrationReport;
      };

      if (!res.ok || !data.report) {
        setError(
          data.error ??
            "Migration did not complete. Your local browser data remains completely untouched."
        );
        return;
      }

      setReport(data.report);
      // Do NOT clear localStorage automatically so user always retains local backup
      window.localStorage.setItem("fitos-migration-completed-v1", new Date().toISOString());
    } catch {
      setError("Network error during migration. Your local data was not modified.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <Badge variant="default" className="mb-2">
            <ShieldCheck className="h-3 w-3" />
            Zero-Data-Loss Migration
          </Badge>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#000000]">
            Local to Cloud Migration
          </h1>
          <p className="mt-1 text-sm text-[#000000]">
            Preview and safely import your browser-stored FitOS records into PostgreSQL using
            an idempotent transaction. Local data is never deleted automatically.
          </p>
        </div>

        <GlassCard className="space-y-5">
          {status !== "authenticated" && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs text-[#000000]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  Sign in first to associate imported records with your authenticated account.
                  Your local preview remains intact.
                </p>
              </div>
              <Button asChild size="sm">
                <Link href="/login">Sign In</Link>
              </Button>
            </div>
          )}

          {snapshot && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Health profile", snapshot.payload.profile ? 1 : 0],
                  ["Custom foods", snapshot.payload.customFoods.length],
                  ["Meal logs", snapshot.payload.mealLogs.length],
                  ["Weight logs", snapshot.payload.weightLogs.length],
                  ["Hydration logs", snapshot.payload.hydrationLogs.length],
                  ["Activity logs", snapshot.payload.workoutLogs.length],
                  ["Sleep logs", snapshot.payload.sleepLogs.length],
                  ["Malformed skipped", snapshot.malformedCount],
                ].map(([label, count]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3"
                  >
                    <p className="text-[11px] text-[#000000]">{label}</p>
                    <p className="mt-1 text-xl font-semibold text-[#000000] tabular-nums">
                      {count}
                    </p>
                  </div>
                ))}
              </div>

              {error && (
                <div className="rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] p-3 text-xs text-[#000000]">
                  {error}
                </div>
              )}

              {report && (
                <div className="rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] p-4 text-xs text-[#000000]">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-[#000000]" />
                    Migration verified ({report.migrationKey})
                  </div>
                  <p className="mt-1.5 tabular-nums text-[#000000]">
                    Imported: {report.profilesImported} profile · {report.customFoodsImported} custom
                    foods · {report.mealEntriesImported} meals · {report.weightRecordsImported}{" "}
                    weight · {report.hydrationRecordsImported} hydration ·{" "}
                    {report.activityRecordsImported} workouts · {report.sleepRecordsImported} sleep
                    · Skipped duplicates: {report.skippedRecords}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#000000]/[0.08] pt-4">
                <Button variant="outline" onClick={handleDownloadBackup}>
                  <Download className="h-4 w-4" />
                  Download JSON Backup
                </Button>

                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="ghost">
                    <Link href="/">Continue to Dashboard</Link>
                  </Button>
                  <Button
                    onClick={handleRunMigration}
                    disabled={running || !session?.user || snapshot.totalValidRecords === 0}
                  >
                    {running ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Database className="h-4 w-4" />
                    )}
                    Confirm & Migrate ({snapshot.totalValidRecords})
                  </Button>
                </div>
              </div>
            </>
          )}
        </GlassCard>
      </div>
    </AppShell>
  );
}
