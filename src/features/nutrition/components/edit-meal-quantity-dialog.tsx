"use client";

import React, { useMemo, useState } from "react";
import { Pencil } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MealLogEntry } from "../types/nutrition-types";
import {
  roundForDisplay,
  scaleMealEntrySnapshot,
} from "../services/nutrition-calculator";

export function EditMealQuantityDialog({
  entry,
  onSave,
}: {
  entry: MealLogEntry;
  onSave: (entryId: string, newQuantityInGrams: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [grams, setGrams] = useState(roundForDisplay(entry.quantityInGrams, 1));

  const preview = useMemo(() => {
    if (!Number.isFinite(grams) || grams <= 0) return null;
    return scaleMealEntrySnapshot(entry, grams);
  }, [entry, grams]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!preview) return;
    onSave(entry.id, grams);
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setGrams(roundForDisplay(entry.quantityInGrams, 1));
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="rounded-full p-1.5 text-[#000000] transition-colors hover:bg-[#FFFFFF] hover:text-[#000000] cursor-pointer"
          aria-label={`Edit quantity for ${entry.foodNameSnapshot}`}
          title="Edit quantity"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Edit quantity</DialogTitle>
          <DialogDescription>{entry.foodNameSnapshot}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={`edit-g-${entry.id}`}>Quantity (g / ml equivalent)</Label>
            <Input
              id={`edit-g-${entry.id}`}
              type="number"
              min={1}
              step="1"
              value={grams}
              onChange={(e) => setGrams(parseFloat(e.target.value) || 0)}
            />
          </div>
          {preview && (
            <div className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3 text-xs tabular-nums">
              <strong className="text-[#000000]">
                {roundForDisplay(preview.calories, 0)} kcal
              </strong>{" "}
              · P {roundForDisplay(preview.protein, 1)}g · C{" "}
              {roundForDisplay(preview.carbohydrates, 1)}g · F{" "}
              {roundForDisplay(preview.fat, 1)}g
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!preview}>
              Update Entry
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
