"use client";

import { cn } from "@/lib/utils";

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  title?: string;
  className?: string;
}

export function Switch({ checked, onChange, label, disabled, title, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={title}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-45",
        checked ? "border-success bg-success" : "border-line-strong bg-surface-muted",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn("size-[18px] rounded-full bg-white shadow-sm transition-transform", checked ? "translate-x-[22px]" : "translate-x-[2px]")}
      />
    </button>
  );
}
