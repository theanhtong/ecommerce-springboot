"use client";

import { useId, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Textarea({ label, hint, error, id, className, rows = 4, ...rest }: TextareaProps) {
  const autoId = useId();
  const areaId = id ?? autoId;
  const message = error ?? hint;
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      {label && (
        <label htmlFor={areaId} className="truncate text-label uppercase">
          {label}
        </label>
      )}
      <textarea
        id={areaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        className={cn(
          "w-full min-w-0 resize-y rounded-sm border bg-surface px-3 py-2.5 text-ink outline-none placeholder:text-ink-muted",
          error ? "border-danger" : "border-line-strong",
        )}
        {...rest}
      />
      <p className={cn("h-5 truncate text-body-sm", error ? "text-danger" : "text-ink-muted")}>{message}</p>
    </div>
  );
}
