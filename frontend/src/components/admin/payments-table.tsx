"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Button, linkButtonClass, toast } from "@/components/ui";
import { useAdminPayments } from "@/hooks/use-admin";
import { useDebounced } from "@/hooks/use-debounced";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/messages";
import type { AdminPayment, PaymentResult } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { cn, formatVnd } from "@/lib/utils";
import { AdminPageHeader, FilterTabs, Pager, SearchBox } from "./admin-ui";
import { columnHelper, DataTable } from "./data-table";
import { PaymentResultBadge } from "./payment-result";

type Tab = PaymentResult | "ALL";
const TABS: Array<{ key: Tab; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "UNMATCHED", label: "Chưa khớp" },
  { key: "APPLIED", label: "Đã khớp" },
  { key: "EXCESS", label: "Chuyển dư" },
  { key: "LATE", label: "Đến muộn" },
];

const columns = (() => {
  const h = columnHelper<AdminPayment>();
  return h.columns([
    h.accessor("id", { header: "Mã GD", meta: { className: "font-semibold tabular-nums" } }),
    h.display({
      id: "time",
      header: "Thời gian",
      cell: (c) => formatDateTime(c.row.original.transactionAt ?? c.row.original.createdAt),
      meta: { className: "text-ink-muted tabular-nums" },
    }),
    h.accessor("transferContent", {
      header: "Nội dung",
      cell: (c) => <span title={c.getValue() ?? undefined}>{c.getValue() ?? "—"}</span>,
      meta: { className: "max-w-64 truncate text-ink-muted" },
    }),
    h.accessor("result", { header: "Kết quả", cell: (c) => <PaymentResultBadge result={c.getValue()} /> }),
    h.accessor("orderCode", { header: "Đơn hàng", cell: (c) => c.getValue() ?? "—", meta: { className: "tabular-nums" } }),
    h.accessor("amount", { header: "Số tiền", cell: (c) => formatVnd(c.getValue()), meta: { align: "right", className: "font-semibold tabular-nums" } }),
    h.display({
      id: "actions",
      header: "Thao tác",
      cell: (c) =>
        c.row.original.orderCode ? (
          <Link href={`/admin/orders/${c.row.original.orderCode}`} className={linkButtonClass()}>
            Xem đơn
          </Link>
        ) : (
          <AssignCell payment={c.row.original} />
        ),
      meta: { align: "right" },
    }),
  ]);
})();

export function PaymentsTable() {
  const [tab, setTab] = useState<Tab>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const q = useDebounced(search.trim());
  const { data, isPending, error, isPlaceholderData } = useAdminPayments({ result: tab === "ALL" ? undefined : tab, q: q || undefined, page });

  return (
    <>
      <AdminPageHeader title="Giao dịch" description="Tiền vào tài khoản qua webhook SePay" />
      <FilterTabs
        tabs={TABS}
        active={tab}
        onChange={(t) => {
          setTab(t);
          setPage(0);
        }}
        className="mb-4"
      />
      <div className="mb-4">
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(0);
          }}
          placeholder="Nội dung chuyển khoản, mã đơn, mã tham chiếu"
        />
      </div>
      <DataTable
        columns={columns}
        data={data?.content}
        getRowId={(p) => String(p.id)}
        loading={isPending}
        error={error ? errorMessage(error) : null}
        empty="Chưa có giao dịch nào."
        className={cn("transition-opacity", isPlaceholderData && "opacity-60")}
      />
      {data && <Pager page={data.page} totalPages={data.totalPages} total={data.totalElements} onChange={setPage} />}
    </>
  );
}

function AssignCell({ payment: p }: { payment: AdminPayment }) {
  const qc = useQueryClient();
  const [assigning, setAssigning] = useState(false);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);

  const assign = async () => {
    const orderCode = code.trim().toUpperCase();
    if (!orderCode) return;
    setPending(true);
    try {
      await api<AdminPayment>(`/admin/payments/${p.id}/assign`, { method: "POST", body: { orderCode } });
      toast.success(`Đã gán giao dịch #${p.id} vào ${orderCode}`);
      setAssigning(false);
      void qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <>
  {p.result !== "UNMATCHED" ? (
    <span className="text-ink-muted">—</span>
  ) : assigning ? (
    <form
      className="flex items-center justify-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void assign();
      }}
    >
      <input
        autoFocus
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Mã đơn"
        aria-label="Mã đơn cần gán"
        className="h-9 w-32 rounded-sm border border-line-strong bg-surface px-2 text-body-sm uppercase outline-none focus:border-ink"
      />
      <button type="submit" disabled={pending || !code.trim()} className="h-9 cursor-pointer rounded-sm bg-primary px-3 text-body-sm font-semibold text-on-primary disabled:opacity-50">
        Gán
      </button>
      <button type="button" onClick={() => setAssigning(false)} className="cursor-pointer text-body-sm text-ink-muted hover:text-ink">
        Huỷ
      </button>
    </form>
  ) : (
    <Button size="sm" variant="secondary" onClick={() => setAssigning(true)}>
      Gán vào đơn
    </Button>
  )}
    </>
  );
}
