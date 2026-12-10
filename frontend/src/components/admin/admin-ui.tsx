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

export function Table({ children, className, tableClassName }: { children: ReactNode; className?: string; tableClassName?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-md border border-line bg-surface shadow-card", className)}>
      <table className={cn("w-full border-collapse text-left text-body-sm", tableClassName ?? "min-w-[720px]")}>{children}</table>
    </div>
  );
}

export function Th({ className, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn("h-11 whitespace-nowrap border-b border-line-strong/40 bg-surface px-4 text-label font-semibold uppercase text-ink-muted", className)}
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

export function FilterTabs<K extends string>({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: Array<{ key: K; label: string; count?: number }>;
  active: K;
  onChange: (key: K) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]", className)}>
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={t.key === active}
          onClick={() => onChange(t.key)}
          className={cn(
            "-mb-px flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-body-sm",
            t.key === active ? "border-primary font-semibold text-primary" : "border-transparent text-ink-muted hover:text-ink",
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="tabular-nums text-ink-muted">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Pager({ page, totalPages, total, onChange }: { page: number; totalPages: number; total: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null;
  const btn = "inline-flex h-9 cursor-pointer items-center rounded-sm border border-line-strong bg-surface px-4 text-body-sm font-semibold hover:enabled:border-ink disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-body-sm">
      <span className="text-ink-muted">
        Trang {page + 1} / {totalPages} · {total} kết quả
      </span>
      <div className="flex gap-2">
        <button type="button" className={btn} disabled={page === 0} onClick={() => onChange(page - 1)}>
          Trước
        </button>
        <button type="button" className={btn} disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>
          Sau
        </button>
      </div>
    </div>
  );
}

export function TableMessage({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="h-32 px-4 text-center text-ink-muted">
        {children}
      </td>
    </tr>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <div className="relative flex w-full max-w-sm items-center">
      <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="pointer-events-none absolute left-3 size-[18px] text-ink-muted">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-sm border border-line-strong bg-surface pl-10 pr-3 text-body-sm outline-none placeholder:text-ink-muted focus:border-ink"
      />
    </div>
  );
}

export function DateRange({
  from,
  to,
  onChange,
}: {
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
}) {
  const input =
    "h-10 rounded-sm border border-line-strong bg-surface px-3 text-body-sm tabular-nums outline-none focus:border-ink";
  return (
    <div className="flex flex-wrap items-center gap-2 text-body-sm text-ink-muted">
      <label className="flex items-center gap-2">
        Từ
        <input type="date" aria-label="Từ ngày" value={from} max={to || undefined} onChange={(e) => onChange({ from: e.target.value, to })} className={input} />
      </label>
      <label className="flex items-center gap-2">
        đến
        <input type="date" aria-label="Đến ngày" value={to} min={from || undefined} onChange={(e) => onChange({ from, to: e.target.value })} className={input} />
      </label>
      {(from || to) && (
        <button type="button" onClick={() => onChange({ from: "", to: "" })} className="cursor-pointer px-1 font-semibold text-ink-muted hover:text-ink">
          Xoá lọc ngày
        </button>
      )}
    </div>
  );
}

export function ErrorRow({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="h-32 px-4 text-center text-danger">
        {message}
      </td>
    </tr>
  );
}
