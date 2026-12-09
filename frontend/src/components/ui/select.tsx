"use client";

import { useId, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
  compact?: boolean;
}

export function Select({ label, hint, error, options, compact, id, className, ...rest }: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const message = error ?? hint;
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      {label && (
        <label htmlFor={selectId} className="truncate text-label uppercase">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          className={cn(
            compact ? "h-10 text-body-sm" : "h-11",
            "w-full min-w-0 cursor-pointer appearance-none rounded-sm border bg-surface pl-3 pr-9 text-ink outline-none focus:border-ink",
            error ? "border-danger" : "border-line-strong",
          )}
          {...rest}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 size-4 text-ink-muted" />
      </div>
      {!compact && <p className={cn("h-5 truncate text-body-sm", error ? "text-danger" : "text-ink-muted")}>{message}</p>}
    </div>
  );
}
