"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, linkButtonClass } from "@/components/ui";
import { useAdminCustomers, useCustomerCounts } from "@/hooks/use-admin";
import { useDebounced } from "@/hooks/use-debounced";
import { errorMessage } from "@/lib/api/messages";
import type { CustomerSummary } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { cn, formatVnd } from "@/lib/utils";
import { AdminPageHeader, DateRange, FilterTabs, Pager, SearchBox } from "./admin-ui";
import { columnHelper, DataTable } from "./data-table";

type Tab = "ALL" | "ACTIVE" | "LOCKED";

const columns = (() => {
  const h = columnHelper<CustomerSummary>();
  return h.columns([
    h.accessor("fullName", { header: "Khách hàng", meta: { className: "font-semibold" } }),
    h.accessor("email", { header: "Email", meta: { className: "text-ink-muted" } }),
    h.accessor("phone", { header: "Số điện thoại", cell: (c) => c.getValue() ?? "—", meta: { className: "tabular-nums text-ink-muted" } }),
    h.accessor("emailVerified", {
      header: "Xác thực email",
      cell: (c) => (c.getValue() ? <Badge tone="success">Đã xác thực</Badge> : <Badge tone="warning">Chưa xác thực</Badge>),
    }),
    h.accessor("locked", { header: "Tài khoản", cell: (c) => (c.getValue() ? <Badge tone="danger">Đã khoá</Badge> : <Badge tone="success">Hoạt động</Badge>) }),
    h.accessor("orderCount", { header: "Đơn", meta: { align: "right", className: "tabular-nums" } }),
    h.accessor("deliveredSpent", { header: "Đã chi", cell: (c) => formatVnd(c.getValue()), meta: { align: "right", className: "font-semibold tabular-nums" } }),
    h.accessor("createdAt", { header: "Tham gia", cell: (c) => formatDate(c.getValue()), meta: { className: "text-ink-muted tabular-nums" } }),
    h.display({
      id: "actions",
      header: "Thao tác",
      cell: (c) => (
        <Link href={`/admin/customers/${c.row.original.id}`} className={linkButtonClass()}>
          Xem
        </Link>
      ),
      meta: { align: "right" },
    }),
  ]);
})();

export function CustomersTable() {
  const [tab, setTab] = useState<Tab>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [range, setRange] = useState({ from: "", to: "" });
  const q = useDebounced(search.trim());
  const dates = { from: range.from || undefined, to: range.to || undefined };
  const counts = useCustomerCounts(dates).data;
  const { data, isPending, error, isPlaceholderData } = useAdminCustomers({
    q: q || undefined,
    locked: tab === "ALL" ? undefined : tab === "LOCKED",
    ...dates,
    page,
  });

  return (
    <>
      <AdminPageHeader title="Khách hàng" description={data ? `${data.totalElements} khách hàng` : undefined} />
      <FilterTabs
        tabs={(
          [
            { key: "ALL", label: "Tất cả" },
            { key: "ACTIVE", label: "Hoạt động" },
            { key: "LOCKED", label: "Đã khoá" },
          ] as Array<{ key: Tab; label: string }>
        ).map((t) => ({ ...t, count: counts?.[t.key] || undefined }))}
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
          placeholder="Tên, email, số điện thoại"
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
        getRowId={(c) => String(c.id)}
        loading={isPending}
        error={error ? errorMessage(error) : null}
        empty="Không có khách hàng nào."
        className={cn("transition-opacity", isPlaceholderData && "opacity-60")}
      />
      {data && <Pager page={data.page} totalPages={data.totalPages} total={data.totalElements} onChange={setPage} />}
    </>
  );
}
