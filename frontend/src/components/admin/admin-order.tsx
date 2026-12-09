"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, Minus, Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Badge, Button, confirm, Price, Select, Textarea, Thumb, toast } from "@/components/ui";
import { OrderInfo, OrderItems, OrderTotals, PageState, Spinner } from "@/components/order/order-parts";
import { useAdminOrder, useAdminPayments } from "@/hooks/use-admin";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/messages";
import type { AdminOrder as AdminOrderData, AddressInput, OrderStatus } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { formatVnd } from "@/lib/utils";
import { AddressFields } from "./address-fields";
import { AdminPageHeader, Panel } from "./admin-ui";
import { PaymentResultBadge } from "./payment-result";

const STATUS_ACTION: Record<OrderStatus, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Xác nhận đơn",
  SHIPPING: "Bắt đầu giao",
  DELIVERED: "Đã giao thành công",
  CANCELLED: "Huỷ đơn",
  RETURNED: "Khách trả hàng",
};

function useOrderAction(code: string) {
  const qc = useQueryClient();
  const [pending, setPending] = useState(false);
  const run = async (path: string, method: "PATCH" | "PUT", body: unknown, success: string) => {
    setPending(true);
    try {
      const data = await api<AdminOrderData>(`/admin/orders/${code}${path}`, { method, body });
      qc.setQueryData(["admin", "order", code], data);
      void qc.invalidateQueries({ queryKey: ["admin", "orders"] });
      void qc.invalidateQueries({ queryKey: ["admin", "order-counts"] });
      void qc.invalidateQueries({ queryKey: ["admin", "stats"] });
      toast.success(success);
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    } finally {
      setPending(false);
    }
  };
  return { run, pending };
}

export function AdminOrder({ code }: { code: string }) {
  const { data, isPending, error } = useAdminOrder(code);
  const payments = useAdminPayments({ q: code });
  const [editing, setEditing] = useState<"items" | "address" | null>(null);

  if (isPending) return <Spinner />;
  if (!data) return <PageState title="Không tải được đơn hàng" description={errorMessage(error)} />;
  const order = data.order;
  const editable = (order.status === "PENDING" || order.status === "CONFIRMED") && order.paymentStatus === "UNPAID";
  const addressEditable = order.status === "PENDING" || order.status === "CONFIRMED";
  const orderPayments = payments.data?.content.filter((p) => p.orderCode === code) ?? [];

  return (
    <>
      <Link href="/admin/orders" className="mb-3 flex w-fit items-center gap-1 text-body-sm text-ink-muted hover:text-ink">
        <ChevronLeft aria-hidden className="size-4" />
        Đơn hàng
      </Link>
      <AdminPageHeader
        title={order.code}
        description={`${data.customerName} · ${data.customerEmail} · ${formatDateTime(order.createdAt)}`}
        actions={
          <>
            <Badge status={order.status} />
            <Badge status={order.paymentStatus} />
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel
            title="Sản phẩm"
            action={
              editable && editing !== "items" ? (
                <Button size="sm" variant="secondary" onClick={() => setEditing("items")}>
                  Sửa số lượng
                </Button>
              ) : undefined
            }
          >
            {editing === "items" ? <ItemsEditor data={data} onDone={() => setEditing(null)} /> : <OrderItems order={order} />}
            <div className="border-t border-line pt-4">
              <OrderTotals order={order} />
            </div>
          </Panel>
          <Panel title="Giao dịch thanh toán">
            {order.paymentMethod === "COD" ? (
              <p className="text-body-sm text-ink-muted">Đơn thanh toán khi nhận hàng, tự chuyển sang đã thanh toán khi giao thành công.</p>
            ) : orderPayments.length === 0 ? (
              <p className="text-body-sm text-ink-muted">Chưa có giao dịch nào khớp với đơn này.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {orderPayments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 py-3 text-body-sm">
                    <span className="font-semibold tabular-nums">#{p.id}</span>
                    <span className="text-ink-muted tabular-nums">{formatDateTime(p.transactionAt ?? p.createdAt)}</span>
                    <span className="min-w-0 flex-1 truncate text-ink-muted">{p.transferContent}</span>
                    <PaymentResultBadge result={p.result} />
                    <span className="font-semibold tabular-nums">{formatVnd(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
        <div className="flex flex-col gap-6">
          <Panel title="Xử lý đơn">
            <StatusActions data={data} />
          </Panel>
          <Panel
            title="Thông tin"
            action={
              addressEditable && editing !== "address" ? (
                <Button size="sm" variant="secondary" onClick={() => setEditing("address")}>
                  Sửa địa chỉ
                </Button>
              ) : undefined
            }
          >
            {editing === "address" ? <AddressEditor code={code} defaults={order.address} onDone={() => setEditing(null)} /> : <OrderInfo order={order} />}
          </Panel>
          <Panel title="Khách hàng">
            <Link href={`/admin/customers/${data.customerId}`} className="flex flex-col text-body-sm hover:text-primary">
              <span className="font-semibold">{data.customerName}</span>
              <span className="text-ink-muted">{data.customerEmail}</span>
            </Link>
          </Panel>
        </div>
      </div>
    </>
  );
}

function StatusActions({ data }: { data: AdminOrderData }) {
  const order = data.order;
  const { run, pending } = useOrderAction(order.code);
  const allowed = [...data.allowedNextStatuses].sort((a, b) => Number(a === "CANCELLED" || a === "RETURNED") - Number(b === "CANCELLED" || b === "RETURNED"));
  const [target, setTarget] = useState<OrderStatus | "">("");
  const [note, setNote] = useState("");
  const value = allowed.includes(target as OrderStatus) ? target : (allowed[0] ?? "");
  const refundable =
    (order.paymentStatus === "PAID" || (order.paymentStatus !== "REFUNDED" && order.paidAmount > 0)) &&
    (order.status === "CANCELLED" || order.status === "RETURNED");
  const needsPayment = order.paymentMethod === "BANK_QR" && order.paymentStatus !== "PAID" && order.status === "PENDING";

  return (
    <div className="flex flex-col gap-1">
      {allowed.length > 0 ? (
        <>
          <Select
            label="Chuyển trạng thái"
            value={value}
            onChange={(e) => setTarget(e.target.value as OrderStatus)}
            options={allowed.map((s) => ({ value: s, label: STATUS_ACTION[s] }))}
          />
          <Textarea label="Ghi chú" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Không bắt buộc" maxLength={255} />
          {needsPayment && value === "CONFIRMED" && <p className="pb-3 text-body-sm text-warning">Đơn chuyển khoản chưa nhận tiền nên chưa xác nhận được.</p>}
          <Button
            loading={pending}
            disabled={!value}
            variant={value === "CANCELLED" ? "danger" : "primary"}
            className="self-start"
            onClick={async () => {
              if (value === "CANCELLED" && !(await confirm({ title: `Huỷ đơn ${order.code}?`, description: "Hàng trong đơn sẽ được trả về kho.", confirmText: "Huỷ đơn", cancelText: "Giữ đơn", danger: true }))) return;
              if (await run("/status", "PATCH", { status: value, note: note.trim() || undefined }, "Đã cập nhật trạng thái")) setNote("");
            }}
          >
            Cập nhật
          </Button>
        </>
      ) : (
        <p className="text-body-sm text-ink-muted">Đơn đã ở trạng thái cuối, không thể chuyển tiếp.</p>
      )}
      {refundable && (
        <Button
          variant="secondary"
          loading={pending}
          className="mt-4 self-start"
          onClick={async () => {
            if (await confirm({ title: "Đánh dấu đã hoàn tiền?", description: "Chỉ xác nhận khi đã chuyển trả tiền cho khách.", confirmText: "Đã hoàn tiền" }))
              void run("/payment", "PATCH", { status: "REFUNDED" }, "Đã đánh dấu hoàn tiền");
          }}
        >
          Đánh dấu đã hoàn tiền
        </Button>
      )}
    </div>
  );
}

function ItemsEditor({ data, onDone }: { data: AdminOrderData; onDone: () => void }) {
  const { run, pending } = useOrderAction(data.order.code);
  const [qty, setQty] = useState<Record<number, number>>(() => Object.fromEntries(data.order.items.map((i) => [i.id, i.quantity])));
  const [note, setNote] = useState("");
  const changes = data.order.items.filter((i) => qty[i.id] !== i.quantity).map((i) => ({ orderItemId: i.id, quantity: qty[i.id] }));
  const remaining = Object.values(qty).reduce((s, n) => s + n, 0);

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y divide-line">
        {data.order.items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 py-3 first:pt-0">
            <Thumb src={item.imageUrl} alt={item.itemName} className={qty[item.id] === 0 ? "w-12 opacity-40" : "w-12"} />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-semibold">{item.itemName}</span>
              <span className="text-body-sm text-ink-muted">
                {item.color} · {item.size} · {formatVnd(item.unitPrice)}
              </span>
            </div>
            <div className="flex h-9 items-center rounded-sm border border-line-strong">
              <button type="button" aria-label="Giảm" className="flex size-9 cursor-pointer items-center justify-center disabled:opacity-30" disabled={qty[item.id] === 0} onClick={() => setQty((q) => ({ ...q, [item.id]: q[item.id] - 1 }))}>
                <Minus className="size-4" />
              </button>
              <span className="w-8 text-center tabular-nums">{qty[item.id]}</span>
              <button type="button" aria-label="Tăng" className="flex size-9 cursor-pointer items-center justify-center disabled:opacity-30" disabled={qty[item.id] >= 999} onClick={() => setQty((q) => ({ ...q, [item.id]: q[item.id] + 1 }))}>
                <Plus className="size-4" />
              </button>
            </div>
            <Price value={item.unitPrice * qty[item.id]} size="sm" className="hidden w-24 justify-end sm:inline-flex" />
          </li>
        ))}
      </ul>
      <Textarea label="Lý do" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: khách đổi ý giảm số lượng" maxLength={255} />
      {remaining === 0 && <p className="text-body-sm text-danger">Đơn phải còn ít nhất một sản phẩm, hãy huỷ đơn thay vì xoá hết.</p>}
      <div className="flex gap-3">
        <Button
          loading={pending}
          disabled={changes.length === 0 || remaining === 0}
          onClick={async () => {
            if (await run("/items", "PATCH", { items: changes, note: note.trim() || undefined }, "Đã cập nhật sản phẩm")) onDone();
          }}
        >
          Lưu thay đổi
        </Button>
        <Button variant="secondary" onClick={onDone}>
          Huỷ
        </Button>
      </div>
    </div>
  );
}

function AddressEditor({ code, defaults, onDone }: { code: string; defaults: { recipientName: string; recipientPhone: string }; onDone: () => void }) {
  const { run, pending } = useOrderAction(code);
  return (
    <AddressFields
      pending={pending}
      defaults={defaults}
      onCancel={onDone}
      onSubmit={async (address: AddressInput, note: string) => {
        if (await run("/address", "PUT", { address, note: note || undefined }, "Đã cập nhật địa chỉ")) onDone();
      }}
    />
  );
}
