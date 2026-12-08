"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface QuantityStepperProps {
  value: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
}

export function QuantityStepper({ value, onChange, min = 1, max = 99, disabled }: QuantityStepperProps) {
  const set = (next: number) => onChange?.(Math.max(min, Math.min(max, next)));
  const btn =
    "flex h-full w-11 cursor-pointer items-center justify-center rounded-full text-ink focus-visible:outline-offset-[-4px] disabled:cursor-not-allowed disabled:opacity-35";
  return (
    <div
      role="group"
      aria-label="Số lượng"
      className={cn(
        "inline-flex h-11 shrink-0 items-center rounded-full border border-line-strong",
        disabled && "opacity-60",
      )}
    >
      <button type="button" aria-label="Giảm" className={btn} disabled={disabled || value <= min} onClick={() => set(value - 1)}>
        <Minus aria-hidden className="size-4" />
      </button>
      <span aria-live="polite" className="w-8 text-center font-semibold tabular-nums">
        {value}
      </span>
      <button type="button" aria-label="Tăng" className={btn} disabled={disabled || value >= max} onClick={() => set(value + 1)}>
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  );
}
