"use client";

import React from "react";
import { Info } from "lucide-react";
import type { FoodRecord, ServingOption } from "../types/nutrition-types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface ServingSelectorProps {
  food: FoodRecord;
  selectedOption: ServingOption;
  quantity: number;
  onSelectOption: (option: ServingOption) => void;
  onQuantityChange: (quantity: number) => void;
}

export function ServingSelector({
  food,
  selectedOption,
  quantity,
  onSelectOption,
  onQuantityChange,
}: ServingSelectorProps) {
  const totalGrams = quantity * selectedOption.gramsEquivalent;
  const unitLabel = food.servingUnit === "ml" ? "ml" : "g";

  const customGramOption: ServingOption = {
    id: `${food.id}-srv-exact-${unitLabel}`,
    label: `Custom (${unitLabel})`,
    unit: unitLabel,
    gramsEquivalent: 1,
    isApproximate: false,
  };

  const options = [
    ...food.servingOptions,
    ...(food.servingOptions.some((o) => o.gramsEquivalent === 1) ? [] : [customGramOption]),
  ];

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label>Serving size</Label>
        <div className="flex flex-wrap gap-1.5">
          {options.map((opt) => {
            const active = selectedOption.id === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onSelectOption(opt);
                  if (opt.gramsEquivalent === 1 && quantity < 10) {
                    onQuantityChange(food.servingSize || 100);
                  } else if (opt.gramsEquivalent !== 1 && quantity > 20) {
                    onQuantityChange(1);
                  }
                }}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-all cursor-pointer",
                  active
                    ? "border-[#000000] bg-[#000000] text-[#FFFFFF]"
                    : "border-[#000000] bg-[#FFFFFF] text-[#000000] hover:bg-[#FFFFFF]"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="srv-qty">
            Quantity ({selectedOption.gramsEquivalent === 1 ? unitLabel : "servings"})
          </Label>
          <Input
            id="srv-qty"
            type="number"
            min={0.25}
            step={selectedOption.gramsEquivalent === 1 ? 5 : 0.25}
            value={quantity}
            onChange={(e) => {
              const next = parseFloat(e.target.value);
              if (Number.isNaN(next)) {
                onQuantityChange(0);
              } else {
                onQuantityChange(Math.max(0, next));
              }
            }}
          />
        </div>

        <div className="flex flex-col justify-end rounded-xl border border-[#000000] bg-[#FFFFFF] px-3 py-2">
          <span className="text-[10.5px] text-[#000000]">Calculated weight</span>
          <span className="text-sm font-semibold text-[#000000] tabular-nums">
            {Number.isFinite(totalGrams) ? Math.round(totalGrams * 10) / 10 : 0} {unitLabel}
          </span>
        </div>
      </div>

      {selectedOption.isApproximate && (
        <p className="flex items-start gap-1.5 text-[11px] text-[#000000]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Approximate serving conversion. Switch to <strong>Custom ({unitLabel})</strong> to
            enter an exact weighed amount.
          </span>
        </p>
      )}
    </div>
  );
}
