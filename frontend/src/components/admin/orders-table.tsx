"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, linkButtonClass } from "@/components/ui";
import { useAdminOrders } from "@/hooks/use-admin";
import { useOrderCounts } from "@/hooks/use-account";
import { useDebounced } from "@/hooks/use-debounced";
import { errorMessage } from "@/lib/api/messages";
import type { AdminOrderSummary, OrderStatus } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { cn, formatVnd } from "@/lib/utils";
import { AdminPageHeader, DateRange, FilterTabs, Pager, SearchBox } from "./admin-ui";
import { columnHelper, DataTable } from "./data-table";

type Tab = OrderStatus | "ALL";
const TABS: Array<{ key: Tab; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ xác nhận" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "SHIPPING", label: "Đang giao" },
  { key: "DELIVERED", label: "Đã giao" },
  { key: "CANCELLED", label: "Đã huỷ" },
  { key: "RETURNED", label: "Trả hàng" },
];

const columns = (() => {
  const h = columnHelper<AdminOrderSummary>();
  return h.columns([
    h.accessor("code", { header: "Mã đơn", meta: { className: "font-semibold tabular-nums" } }),
    h.accessor("recipientName", {
      header: "Người nhận",
      cell: (c) => (
        <span className="flex flex-col">
          <span>
            {c.getValue()} · <span className="tabular-nums">{c.row.original.recipientPhone}</span>
          </span>
          <span className="text-ink-muted">{c.row.original.customerEmail}</span>
        </span>
      ),
    }),
    h.accessor("status", { header: "Trạng thái", cell: (c) => <Badge status={c.getValue()} /> }),
    h.accessor("paymentMethod", { header: "Phương thức", cell: (c) => (c.getValue() === "COD" ? "COD" : "Chuyển khoản QR"), meta: { className: "text-ink-muted" } }),
    h.accessor("paymentStatus", { header: "Thanh toán", cell: (c) => <Badge status={c.getValue()} /> }),
    h.accessor("totalQuantity", { header: "SL", meta: { align: "right", className: "tabular-nums" } }),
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

export function OrdersTable() {
  const [tab, setTab] = useState<Tab>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [range, setRange] = useState({ from: "", to: "" });
  const q = useDebounced(search.trim());
  const dates = { from: range.from || undefined, to: range.to || undefined };
  const counts = useOrderCounts("/admin/orders", true, dates).data;
  const { data, isPending, error, isPlaceholderData } = useAdminOrders({
    status: tab === "ALL" ? undefined : tab,
    q: q || undefined,
    ...dates,
    page,
  });

  return (
    <>
      <AdminPageHeader title="Đơn hàng" description={data ? `${data.totalElements} đơn` : undefined} />
      <FilterTabs
        tabs={TABS.map((t) => ({ ...t, count: counts?.[t.key] || undefined }))}
        active={tab}
        onChange={(t) => {
          setTab(t);
          setPage(0);
        }}
        className="mb-4"
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(0);
          }}
          placeholder="Mã đơn, email, tên hoặc số điện thoại"
        />
        <DateRange
          from={range.from}
          to={range.to}
          onChange={(r) => {
            setRange(r);
            setPage(0);
          }}
        />
      </div>
      <DataTable
        columns={columns}
        data={data?.content}
        getRowId={(o) => o.code}
        loading={isPending}
        error={error ? errorMessage(error) : null}
        empty="Không có đơn nào."
        className={cn("transition-opacity", isPlaceholderData && "opacity-60")}
      />
      {data && <Pager page={data.page} totalPages={data.totalPages} total={data.totalElements} onChange={setPage} />}
    </>
  );
}
