"use client";

import React, { useState } from "react";
import { Check, Copy, Plus, Printer, ShoppingBasket, Trash2 } from "lucide-react";
import { GlassCard } from "@/components/shared/glass-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatGroceryListText } from "../services/grocery-service";
import type { GroceryItemRecord } from "../types/meal-planner-types";
import { cn } from "@/lib/utils";

interface GroceryListPanelProps {
  items: GroceryItemRecord[];
  onTogglePurchased: (id: string) => void;
  onAddCustom: (name: string, quantity: number, unit: "g" | "ml" | "unit") => void;
  onRemove: (id: string) => void;
}

export function GroceryListPanel({
  items,
  onTogglePurchased,
  onAddCustom,
  onRemove,
}: GroceryListPanelProps) {
  const [copied, setCopied] = useState(false);
  const [newName, setNewName] = useState("");
  const [newQty, setNewQty] = useState(1);

  const grouped = items.reduce<Record<string, GroceryItemRecord[]>>((acc, item) => {
    (acc[item.category] ??= []).push(item);
    return acc;
  }, {});

  const totalCost = items.reduce((sum, i) => sum + i.estimatedCostInr, 0);
  const purchasedCount = items.filter((i) => i.isPurchased).length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatGroceryListText(items));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddCustom(newName.trim(), Math.max(1, newQty), "unit");
    setNewName("");
    setNewQty(1);
  };

  return (
    <GlassCard className="space-y-4" animate={false}>
      <SectionHeader
        title="Weekly Grocery List"
        subtitle={`${purchasedCount}/${items.length} purchased · est. ₹${totalCost} (indicative)`}
        action={
          <div className="flex gap-1.5 print:hidden">
            <Button variant="outline" size="sm" onClick={() => void handleCopy()}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print
            </Button>
          </div>
        }
      />

      <form onSubmit={handleAdd} className="flex gap-2 print:hidden">
        <Input
          placeholder="Add custom grocery item (e.g. Coriander bunch)"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <Input
          type="number"
          min={1}
          value={newQty}
          onChange={(e) => setNewQty(parseInt(e.target.value, 10) || 1)}
          className="w-20"
        />
        <Button type="submit" size="sm" variant="secondary">
          <Plus className="h-3.5 w-3.5" />
          Add
        </Button>
      </form>

      {items.length === 0 ? (
        <div className="flex flex-col items-center py-8 text-center text-xs text-[#000000]">
          <ShoppingBasket className="h-6 w-6 opacity-100" />
          <p className="mt-2">Generate a meal plan to aggregate ingredients automatically.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Object.entries(grouped).map(([category, list]) => (
            <div
              key={category}
              className="rounded-2xl border border-[#000000] bg-[#FFFFFF] p-3.5"
            >
              <div className="mb-2 flex items-center justify-between">
                <Badge variant="muted">{category}</Badge>
                <span className="text-[11px] text-[#000000] tabular-nums">
                  {list.length} item{list.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="space-y-1.5">
                {list.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 hover:bg-[#FFFFFF]"
                  >
                    <button
                      type="button"
                      onClick={() => onTogglePurchased(item.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                    >
                      <span
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                          item.isPurchased
                            ? "border-[#000000] bg-[#000000] text-[#FFFFFF]"
                            : "border-[#000000] bg-[#FFFFFF]"
                        )}
                      >
                        {item.isPurchased && <Check className="h-3 w-3" />}
                      </span>
                      <span
                        className={cn(
                          "truncate text-xs",
                          item.isPurchased
                            ? "text-[#000000] line-through"
                            : "font-medium text-[#000000]"
                        )}
                      >
                        {item.name}
                      </span>
                    </button>
                    <div className="flex shrink-0 items-center gap-2 text-[11px] text-[#000000] tabular-nums">
                      <span>
                        {item.quantity} {item.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        className="rounded-full p-1 hover:bg-[#000000] hover:text-[#000000] print:hidden cursor-pointer"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}
