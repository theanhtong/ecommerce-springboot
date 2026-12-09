import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface RadioCardProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "title"> {
  title: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
}

export function RadioCard({ title, description, aside, className, checked, ...rest }: RadioCardProps) {
  return (
    <label
      className={cn(
        "flex min-w-0 cursor-pointer items-start gap-3 rounded-md border p-4 transition-colors",
        checked ? "border-primary bg-primary-soft/40" : "border-line hover:border-line-strong",
        className,
      )}
    >
      <input type="radio" checked={checked} className="mt-1 size-4 shrink-0 cursor-pointer accent-[var(--primary)]" {...rest} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-semibold">{title}</span>
        {description && <span className="text-body-sm text-ink-muted">{description}</span>}
      </span>
      {aside && <span className="shrink-0">{aside}</span>}
    </label>
  );
}
