"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge, linkButtonClass, Select } from "@/components/ui";
import { useAdminOrders, useStats } from "@/hooks/use-admin";
import { errorMessage } from "@/lib/api/messages";
import type { AdminOrderSummary, LowStock, OrderStatus, TopItem } from "@/lib/api/types";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn, formatVnd } from "@/lib/utils";
import { AdminPageHeader, Panel, StatTile } from "./admin-ui";
import { columnHelper, DataTable } from "./data-table";

const RANGES = [
  { value: "7", label: "7 ngày gần nhất" },
  { value: "30", label: "30 ngày gần nhất" },
  { value: "90", label: "90 ngày gần nhất" },
];

function isoDay(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
}

function dayLabel(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

const orderCols = (() => {
  const h = columnHelper<AdminOrderSummary>();
  return h.columns([
    h.accessor("code", { header: "Mã đơn", meta: { className: "font-semibold tabular-nums" } }),
    h.accessor("recipientName", {
      header: "Khách hàng",
      cell: (c) => (
        <span className="flex flex-col">
          <span>{c.getValue()}</span>
          <span className="text-ink-muted">{c.row.original.customerEmail}</span>
        </span>
      ),
    }),
    h.accessor("status", { header: "Trạng thái", cell: (c) => <Badge status={c.getValue()} /> }),
    h.accessor("paymentStatus", { header: "Thanh toán", cell: (c) => <Badge status={c.getValue()} /> }),
    h.accessor("total", { header: "Tổng tiền", cell: (c) => formatVnd(c.getValue()), meta: { align: "right", className: "font-semibold tabular-nums" } }),
    h.accessor("createdAt", { header: "Thời gian", cell: (c) => formatDateTime(c.getValue()), meta: { className: "text-ink-muted tabular-nums" } }),
    h.display({
      id: "actions",
      header: "Thao tác",
      cell: (c) => (
        <Link href={`/admin/orders/${c.row.original.code}`} className={linkButtonClass()}>
          Xem
        </Link>
      ),
      meta: { align: "right" },
    }),
  ]);
})();

const topCols = (() => {
  const h = columnHelper<TopItem>();
  return h.columns([
    h.display({ id: "rank", header: "#", cell: (c) => c.row.index + 1, meta: { className: "w-10 text-ink-muted tabular-nums" } }),
    h.accessor("itemName", { header: "Sản phẩm", meta: { className: "max-w-[220px] truncate font-semibold" } }),
    h.accessor("quantitySold", { header: "Đã bán", meta: { align: "right", className: "tabular-nums" } }),
    h.accessor("revenue", { header: "Doanh thu", cell: (c) => formatVnd(c.getValue()), meta: { align: "right", className: "font-semibold tabular-nums" } }),
  ]);
})();

const lowCols = (() => {
  const h = columnHelper<LowStock>();
  return h.columns([
    h.accessor("itemName", { header: "Sản phẩm", meta: { className: "max-w-[200px] truncate font-semibold" } }),
    h.display({ id: "variant", header: "Phân loại", cell: (c) => `${c.row.original.color} · ${c.row.original.size}`, meta: { className: "text-ink-muted" } }),
    h.accessor("quantity", {
      header: "Tồn",
      cell: (c) => <Badge tone={c.getValue() <= 1 ? "danger" : "warning"}>{c.getValue() === 0 ? "Hết hàng" : c.getValue()}</Badge>,
      meta: { align: "right" },
    }),
    h.display({
      id: "actions",
      header: "Thao tác",
      cell: (c) => (
        <Link href={`/admin/items/${c.row.original.itemId}`} className={linkButtonClass()}>
          Nhập kho
        </Link>
      ),
      meta: { align: "right" },
    }),
  ]);
})();

export function Dashboard() {
  const [days, setDays] = useState("7");
  const { from, to } = useMemo(() => {
    const now = new Date();
    return { from: isoDay(new Date(now.getTime() - (Number(days) - 1) * 86_400_000)), to: isoDay(now) };
  }, [days]);
  const { overview, top, low } = useStats(from, to);
  const recent = useAdminOrders({ page: 0, size: 6 });
  const s = overview.data;
  const loading = "…";

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Tổng quan"
        description={`${formatDate(`${from}T12:00:00Z`)} – ${formatDate(`${to}T12:00:00Z`)}`}
        actions={<Select compact aria-label="Khoảng thời gian" options={RANGES} value={days} onChange={(e) => setDays(e.target.value)} className="w-52" />}
      />

      {overview.isError && <p className="text-body-sm text-danger">{errorMessage(overview.error)}</p>}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile label="Doanh thu" value={s ? formatVnd(s.deliveredRevenue) : loading} note="Từ đơn đã giao" />
        <StatTile label="Đơn hàng" value={s ? String(s.totalOrders) : loading} note="Đơn mới đặt" />
        <StatTile
          label="Đơn chưa giao"
          value={s ? formatVnd(s.openOrderValue) : loading}
          note={s ? `${(s.ordersByStatus.PENDING ?? 0) + (s.ordersByStatus.CONFIRMED ?? 0) + (s.ordersByStatus.SHIPPING ?? 0)} đơn đang xử lý` : ""}
        />
        <StatTile label="Khách hàng mới" value={s ? String(s.newCustomers) : loading} note="Tài khoản mới đăng ký" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title="Doanh thu đã giao theo ngày">{s ? <RevenueChart daily={s.daily} /> : <div className="h-64" />}</Panel>
        <Panel title="Đơn theo trạng thái" action={<Link href="/admin/orders" className={linkButtonClass("ghost")}>Tất cả đơn</Link>}>
          {s ? <StatusDonut counts={s.ordersByStatus} /> : <div className="h-64" />}
        </Panel>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[15px] font-semibold">Đơn mới nhất</h2>
          <Link href="/admin/orders" className={linkButtonClass("ghost")}>
            Xem tất cả
          </Link>
        </div>
        <DataTable
          columns={orderCols}
          data={recent.data?.content}
          getRowId={(o) => o.code}
          loading={recent.isPending}
          error={recent.error ? errorMessage(recent.error) : null}
          empty="Chưa có đơn hàng nào."
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="flex min-w-0 flex-col gap-3">
          <h2 className="text-[15px] font-semibold">Bán chạy</h2>
          <DataTable
            columns={topCols}
            data={top.data}
            getRowId={(t) => String(t.itemId)}
            loading={top.isPending}
            empty="Chưa có đơn nào được giao trong khoảng này."
            tableClassName="min-w-[420px]"
          />
        </section>
        <section className="flex min-w-0 flex-col gap-3">
          <h2 className="text-[15px] font-semibold">Sắp hết hàng</h2>
          <DataTable
            columns={lowCols}
            data={low.data}
            getRowId={(l) => String(l.modelId)}
            loading={low.isPending}
            empty="Không có phân loại nào sắp hết."
            tableClassName="min-w-[460px]"
          />
        </section>
      </div>
    </div>
  );
}

const STATUS_SLICES: Array<{ status: OrderStatus; label: string; color: string }> = [
  { status: "PENDING", label: "Chờ xác nhận", color: "#d4932a" },
  { status: "CONFIRMED", label: "Đã xác nhận", color: "#2f6fb3" },
  { status: "SHIPPING", label: "Đang giao", color: "#6aa6dc" },
  { status: "DELIVERED", label: "Đã giao", color: "#2e7d46" },
  { status: "RETURNED", label: "Đã trả hàng", color: "#a1a1a8" },
  { status: "CANCELLED", label: "Đã huỷ", color: "#c8402f" },
];

function StatusDonut({ counts }: { counts: Partial<Record<OrderStatus, number>> }) {
  const [active, setActive] = useState<OrderStatus | null>(null);
  const rows = STATUS_SLICES.map((x) => ({ ...x, count: counts[x.status] ?? 0 }));
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const size = 168;
  const stroke = 22;
  const grow = 4;
  const r = (size - stroke - grow) / 2;
  const c = 2 * Math.PI * r;
  const visible = rows.filter((x) => x.count > 0);
  const gap = visible.length > 1 ? 2 : 0;
  const arcs = visible.map((x, i) => {
    const before = visible.slice(0, i).reduce((sum, v) => sum + v.count, 0);
    const len = (x.count / total) * c;
    return { ...x, dash: Math.max(len - gap, 0.5), offset: (before / total) * c };
  });
  const focus = active ? rows.find((x) => x.status === active) : null;
  const pct = (n: number) => (total ? `${Math.round((n / total) * 100)}%` : "0%");

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative" style={{ width: size, height: size }} onMouseLeave={() => setActive(null)}>
        <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90 overflow-visible" role="img" aria-label={`${total} đơn theo trạng thái`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-muted)" strokeWidth={stroke} />
          {arcs.map((a) => (
            <circle
              key={a.status}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={a.color}
              strokeWidth={active === a.status ? stroke + grow : stroke}
              strokeDasharray={`${a.dash} ${c - a.dash}`}
              strokeDashoffset={-a.offset}
              className={cn("cursor-pointer transition-[opacity,stroke-width]", active && active !== a.status && "opacity-30")}
              onMouseEnter={() => setActive(a.status)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[26px] font-semibold leading-8 tabular-nums">{focus ? focus.count : total}</span>
          <span className="max-w-24 text-[12px] leading-4 text-ink-muted">{focus ? `${focus.label} · ${pct(focus.count)}` : "đơn"}</span>
        </div>
      </div>
      <ul className="flex w-full flex-col">
        {rows.map((x) => (
          <li
            key={x.status}
            onMouseEnter={() => x.count > 0 && setActive(x.status)}
            onMouseLeave={() => setActive(null)}
            className={cn(
              "flex h-9 items-center gap-2.5 rounded-sm px-2 text-body-sm transition-opacity",
              active === x.status && "bg-surface-muted/60",
              active && active !== x.status && "opacity-40",
              x.count === 0 && "text-ink-muted",
            )}
          >
            <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: x.color }} />
            <span className="min-w-0 flex-1 truncate">{x.label}</span>
            <span className="w-10 text-right text-ink-muted tabular-nums">{pct(x.count)}</span>
            <span className="w-8 text-right font-semibold tabular-nums">{x.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function compactVnd(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}tr`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
}

function RevenueChart({ daily }: { daily: Array<{ date: string; orders: number; deliveredRevenue: number }> }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...daily.map((d) => d.deliveredRevenue), 0);
  const total = daily.reduce((s, d) => s + d.deliveredRevenue, 0);
  const step = Math.max(1, Math.ceil(daily.length / 10));
  const focus = active === null ? null : daily[active];

  if (max === 0) {
    return <p className="flex min-h-64 flex-1 items-center justify-center text-body-sm text-ink-muted">Chưa có doanh thu từ đơn đã giao trong khoảng này.</p>;
  }
  const ticks = [max, max / 2, 0];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-10 items-baseline justify-between gap-4" aria-live="polite">
        {focus ? (
          <>
            <span className="text-body-sm text-ink-muted">{dayLabel(focus.date)} · {focus.orders} đơn</span>
            <span className="text-[20px] font-semibold tabular-nums">{formatVnd(focus.deliveredRevenue)}</span>
          </>
        ) : (
          <>
            <span className="text-body-sm text-ink-muted">Tổng {daily.length} ngày</span>
            <span className="text-[20px] font-semibold tabular-nums">{formatVnd(total)}</span>
          </>
        )}
      </div>
      <div className="flex gap-3">
        <div className="flex h-56 w-10 shrink-0 flex-col justify-between text-right text-[11px] text-ink-muted tabular-nums">
          {ticks.map((v, i) => (
            <span key={i} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {compactVnd(v)}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div
            className="relative flex h-56 items-end border-b border-line-strong"
            role="img"
            aria-label={`Doanh thu ${daily.length} ngày, cao nhất ${formatVnd(max)}`}
            onMouseLeave={() => setActive(null)}
          >
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line" />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line" />
            {daily.map((d, i) => (
              <div key={d.date} onMouseEnter={() => setActive(i)} className="relative flex h-full min-w-0 flex-1 items-end justify-center px-[2px]">
                <div
                  className={cn("w-full max-w-10 rounded-t-[4px] transition-colors", active === i ? "bg-primary-hover" : "bg-primary", d.deliveredRevenue === 0 && "bg-line")}
                  style={{ height: d.deliveredRevenue > 0 ? `${Math.max(2, (d.deliveredRevenue / max) * 100)}%` : "2px" }}
                />
              </div>
            ))}
          </div>
          <div className="flex">
            {daily.map((d, i) => (
              <span key={d.date} className={cn("min-w-0 flex-1 text-center text-[11px] tabular-nums", active === i ? "font-semibold text-ink" : "text-ink-muted")}>
                {i % step === 0 || active === i ? dayLabel(d.date) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
