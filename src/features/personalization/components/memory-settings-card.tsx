"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Loader2, Sparkles, Trash2 } from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useWellness } from "@/features/wellness/wellness-provider";
import type { CoachingTone, EffectivePreferences } from "@/lib/personalization/types";

export function MemorySettingsCard() {
  const { sessionUser } = useWellness();
  const [prefs, setPrefs] = useState<EffectivePreferences | null>(null);
  const [tone, setTone] = useState<CoachingTone>("calm");
  const [behavioralEnabled, setBehavioralEnabled] = useState(true);
  const [dislikes, setDislikes] = useState("");
  const [workouts, setWorkouts] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadPrefs = useCallback(async () => {
    if (!sessionUser) return;
    const res = await fetch("/api/personalization/preferences");
    if (!res.ok) return;
    const data = (await res.json()) as { preferences: EffectivePreferences };
    setPrefs(data.preferences);
    setTone(data.preferences.coachingTone);
    setBehavioralEnabled(data.preferences.behavioralPersonalizationEnabled);
    setDislikes(data.preferences.foodDislikes.join(", "));
    setWorkouts(data.preferences.preferredWorkoutTypes.join(", "));
  }, [sessionUser]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadPrefs();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadPrefs]);

  const saveMemory = async () => {
    if (!sessionUser) return;
    setSaving(true);
    setNotice(null);
    try {
      const dislikeList = dislikes
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const workoutList = workouts
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await Promise.all([
        fetch("/api/personalization/preferences", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: "coaching_tone", value: tone }),
        }),
        fetch("/api/personalization/preferences", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            key: "behavioral_personalization_enabled",
            value: behavioralEnabled,
          }),
        }),
        fetch("/api/personalization/preferences", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: "food_dislikes", value: dislikeList }),
        }),
        fetch("/api/personalization/preferences", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: "preferred_workout_types", value: workoutList }),
        }),
      ]);
      setNotice("AI memory updated");
      window.setTimeout(() => setNotice(null), 2400);
      await loadPrefs();
    } finally {
      setSaving(false);
    }
  };

  const clearInferred = async () => {
    const res = await fetch("/api/personalization/preferences?mode=inferred", {
      method: "DELETE",
    });
    if (res.ok) {
      setNotice("Optional inferred memories cleared");
      window.setTimeout(() => setNotice(null), 2400);
      await loadPrefs();
    }
  };

  if (!sessionUser) return null;

  return (
    <GlassCard className="mb-5 space-y-4">
      <SectionHeader
        title="Personal AI Memory & Preferences"
        subtitle="Explicit choices override inferred behavior · clearing memory never deletes health logs"
        action={<Sparkles className="h-4 w-4 text-[#000000]" />}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="text-xs font-medium text-[#000000]">Coaching tone</label>
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as CoachingTone)}
            className="mt-1 w-full rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-xs text-[#000000]"
          >
            <option value="calm">Calm &amp; grounded</option>
            <option value="encouraging">Encouraging</option>
            <option value="direct">Direct &amp; concise</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-medium text-[#000000]">Food dislikes (comma separated)</label>
          <input
            value={dislikes}
            onChange={(e) => setDislikes(e.target.value)}
            placeholder="e.g., mushrooms, brinjal"
            className="mt-1 w-full rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-xs text-[#000000]"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-[#000000]">Preferred workout types</label>
          <input
            value={workouts}
            onChange={(e) => setWorkouts(e.target.value)}
            placeholder="e.g., strength, walking"
            className="mt-1 w-full rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-xs text-[#000000]"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-center gap-3 text-xs font-medium text-[#000000] cursor-pointer">
          <Switch
            checked={behavioralEnabled}
            onCheckedChange={setBehavioralEnabled}
          />
          Enable behavioral personalization (uses logged patterns alongside explicit preferences)
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void clearInferred()}>
            <Trash2 className="h-3.5 w-3.5" />
            Clear Inferred Memory
          </Button>
          <Button size="sm" disabled={saving} onClick={() => void saveMemory()}>
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : notice ? (
              <>
                <Check className="h-3.5 w-3.5" />
                {notice}
              </>
            ) : (
              "Save AI Memory"
            )}
          </Button>
        </div>
      </div>

      {prefs && prefs.items.length > 0 && (
        <p className="text-[11px] text-[#000000]">
          {prefs.items.filter((i) => i.isExplicit).length} explicit preference(s) saved ·{" "}
          {prefs.items.filter((i) => !i.isExplicit).length} inferred pattern(s).
        </p>
      )}
    </GlassCard>
  );
}
