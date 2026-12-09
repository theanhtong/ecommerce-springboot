import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function AdminPageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="truncate text-h1">{title}</h1>
        {description && <p className="text-body-sm text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-md border border-line bg-surface shadow-card", className)}>
      <table className="w-full min-w-[720px] border-collapse text-left text-body-sm">{children}</table>
    </div>
  );
}

export function Th({ className, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn("h-11 whitespace-nowrap border-b border-line bg-surface-muted px-4 text-label font-semibold uppercase text-ink-muted", className)}
      {...rest}
    />
  );
}

export function Td({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("h-14 whitespace-nowrap border-b border-line px-4 align-middle", className)} {...rest} />;
}

export function StatTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-md border border-line bg-surface p-5 shadow-card">
      <span className="truncate text-label uppercase text-ink-muted">{label}</span>
      <span className="truncate text-[28px] font-semibold leading-9 tabular-nums">{value}</span>
      {note && <span className="truncate text-body-sm text-ink-muted">{note}</span>}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-4 rounded-md border border-line bg-surface p-5 shadow-card", className)}>
      <div className="flex items-center justify-between gap-4">
        <h2 className="truncate text-[15px] font-semibold leading-[22px]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function FilterTabs({ items, active }: { items: Array<{ label: string; count?: number }>; active: number }) {
  return (
    <div className="mb-4 flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]">
      {items.map((t, i) => (
        <span
          key={t.label}
          className={cn(
            "flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-body-sm",
            i === active ? "border-primary font-semibold text-primary" : "border-transparent text-ink-muted hover:text-ink",
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="tabular-nums text-ink-muted">{t.count}</span>}
        </span>
      ))}
    </div>
  );
}
