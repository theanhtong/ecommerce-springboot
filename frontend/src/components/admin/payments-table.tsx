"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Input, linkButtonClass, Modal, toast } from "@/components/ui";
import { useAdminPayments, usePaymentCounts } from "@/hooks/use-admin";
import { useDebounced } from "@/hooks/use-debounced";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/messages";
import type { AdminOrder, AdminPayment, Order, PaymentResult } from "@/lib/api/types";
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
    h.display({
      id: "details",
      header: "Chi tiết chuyển khoản",
      cell: (c) => <TransferDetails payment={c.row.original} />,
      meta: { className: "max-w-md" },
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
  const counts = usePaymentCounts().data;
  const { data, isPending, error, isPlaceholderData } = useAdminPayments({ result: tab === "ALL" ? undefined : tab, q: q || undefined, page });

  return (
    <>
      <AdminPageHeader title="Giao dịch" description="Tiền vào tài khoản qua webhook SePay" />
      <FilterTabs
        tabs={TABS.map((t) => ({ ...t, count: counts?.[t.key] || undefined }))}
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

function TransferDetails({ payment: p }: { payment: AdminPayment }) {
  const account = p.subAccount ? `${p.accountNumber ?? "—"} (VA ${p.subAccount})` : p.accountNumber;
  const meta = [p.gateway, account && `STK nhận ${account}`, p.referenceCode && `Mã tham chiếu ${p.referenceCode}`, `Mã SePay ${p.providerTxnId}`].filter(
    (m): m is string => Boolean(m),
  );
  return (
    <span className="flex min-w-72 flex-col gap-1 whitespace-normal py-2">
      <span className="break-words font-semibold text-ink">{p.transferContent || "Không có nội dung"}</span>
      <span className="flex flex-wrap gap-x-4 text-caption text-ink-muted tabular-nums">
        {meta.map((m) => (
          <span key={m}>{m}</span>
        ))}
      </span>
      {p.description && p.description !== p.transferContent && (
        <span className="break-words text-caption text-ink-muted">{p.description}</span>
      )}
    </span>
  );
}

const ORDER_CODE = /^DH\d{6}[A-Z2-9]{6}$/;

function AssignCell({ payment: p }: { payment: AdminPayment }) {
  const [open, setOpen] = useState(false);
  if (p.result !== "UNMATCHED") return <span className="text-ink-muted">—</span>;
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        Gán vào đơn
      </Button>
      {open && <AssignDialog payment={p} onClose={() => setOpen(false)} />}
    </>
  );
}

function AssignDialog({ payment: p, onClose }: { payment: AdminPayment; onClose: () => void }) {
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const orderCode = code.trim().toUpperCase();
  const valid = ORDER_CODE.test(orderCode);
  const order = useQuery({
    queryKey: ["admin", "assign-preview", orderCode],
    queryFn: () => api<AdminOrder>(`/admin/orders/${orderCode}`),
    enabled: valid,
    retry: false,
  });
  const o = valid ? order.data?.order : undefined;

  const assign = async () => {
    setPending(true);
    try {
      await api<AdminPayment>(`/admin/payments/${p.id}/assign`, { method: "POST", body: { orderCode } });
      toast.success(`Đã gán giao dịch #${p.id} vào ${orderCode}`);
      onClose();
      void qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Gán giao dịch #${p.id} vào đơn`}
      className="text-left"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={pending} disabled={!o} onClick={() => void assign()}>
            Gán vào đơn
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5 whitespace-normal text-left">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-body-sm">
          <dt className="text-ink-muted">Số tiền</dt>
          <dd className="font-semibold tabular-nums">{formatVnd(p.amount)}</dd>
          <dt className="text-ink-muted">Thời gian</dt>
          <dd className="tabular-nums">{formatDateTime(p.transactionAt ?? p.createdAt)}</dd>
          <dt className="text-ink-muted">Nội dung</dt>
          <dd className="break-words">{p.transferContent || "Không có nội dung"}</dd>
        </dl>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (o) void assign();
          }}
        >
          <Input
            label="Mã đơn"
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="DH261209ABC123"
            maxLength={20}
            error={valid && order.isError ? "Không tìm thấy đơn này" : code.trim() && !valid && orderCode.length >= 14 ? "Mã đơn có dạng DH + 6 số + 6 ký tự" : undefined}
          />
        </form>

        {o && <AssignPreview amount={p.amount} order={o} customer={order.data!.customerName} />}
      </div>
    </Modal>
  );
}

function AssignPreview({ amount, order: o, customer }: { amount: number; order: Order; customer: string }) {
  const remaining = Math.max(o.total - o.paidAmount, 0);
  let tone = "text-ink";
  let result: string;
  if (o.status === "CANCELLED" || o.status === "RETURNED") {
    tone = "text-danger";
    result = `Đơn đã đóng nên giao dịch vào mục "Đến muộn". Shop cần hoàn ${formatVnd(amount)} cho khách.`;
  } else if (o.paymentStatus === "PAID") {
    tone = "text-danger";
    result = `Đơn đã thanh toán đủ nên giao dịch vào mục "Chuyển dư". Shop cần hoàn ${formatVnd(amount)} cho khách.`;
  } else if (amount >= remaining) {
    result =
      amount > remaining
        ? `Đơn thành đã thanh toán. Dư ${formatVnd(amount - remaining)}, shop cần hoàn phần dư.`
        : "Đơn thành đã thanh toán.";
  } else {
    tone = "text-warning";
    result = `Còn thiếu ${formatVnd(remaining - amount)}. Khách nhận email kèm link để chuyển thêm phần còn lại.`;
  }
  return (
    <div className="flex flex-col gap-3 rounded-sm border border-line p-4 text-body-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">
          {o.code} · {customer}
        </span>
        <span className="flex gap-2">
          <Badge status={o.status} />
          <Badge status={o.paymentStatus} />
        </span>
      </div>
      <dl className="grid grid-cols-3 gap-2 tabular-nums">
        <div>
          <dt className="text-ink-muted">Tổng đơn</dt>
          <dd className="font-semibold">{formatVnd(o.total)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Đã nhận</dt>
          <dd className="font-semibold">{formatVnd(o.paidAmount)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Còn thiếu</dt>
          <dd className="font-semibold">{formatVnd(remaining)}</dd>
        </div>
      </dl>
      <p className={tone}>
        <span className="font-semibold">Sau khi gán: </span>
        {result}
      </p>
    </div>
  );
}
