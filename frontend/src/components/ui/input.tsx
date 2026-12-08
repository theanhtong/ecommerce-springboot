"use client";

import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
  suffix?: ReactNode;
}

export function Input({ label, hint, error, icon, suffix, id, className, ...rest }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const message = error ?? hint;
  const messageId = `${inputId}-msg`;

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      {label && (
        <label htmlFor={inputId} className="truncate text-label uppercase text-ink">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <span aria-hidden className="pointer-events-none absolute left-3 text-ink-muted [&_svg]:size-[18px]">
            {icon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(
            "h-11 w-full min-w-0 rounded-sm border bg-surface px-3 text-ink outline-none placeholder:text-ink-muted",
            "focus:outline-none focus-visible:outline-none",
            error ? "border-danger" : "border-line-strong",
            icon ? "pl-10" : undefined,
            suffix ? "pr-24" : undefined,
          )}
          {...rest}
        />
        {suffix && (
          <span className="absolute right-3 whitespace-nowrap text-body-sm text-ink-muted">{suffix}</span>
        )}
      </div>
      <p
        id={messageId}
        className={cn("h-5 truncate text-body-sm", error ? "text-danger" : "text-ink-muted")}
        title={message}
      >
        {message}
      </p>
    </div>
  );
}
