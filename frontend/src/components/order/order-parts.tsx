import { Badge, Price, Thumb } from "@/components/ui";
import type { Order, OrderStatus } from "@/lib/api/types";
import { formatDateTime, PAYMENT_METHOD_LABEL } from "@/lib/format";
import { translateNote } from "@/lib/order-notes";
import { cn, formatVnd } from "@/lib/utils";

type StatusLike = Pick<Order, "status" | "paymentMethod" | "paymentStatus">;

export function awaitingPayment(o: StatusLike) {
  return o.status === "PENDING" && o.paymentMethod === "BANK_QR" && o.paymentStatus === "UNPAID";
}

export function OrderStatusText({ order, className }: { order: StatusLike; className?: string }) {
  if (awaitingPayment(order)) return <Badge tone="warning" className={className}>Chờ thanh toán</Badge>;
  return <Badge status={order.status} className={className} />;
}

export const card = "rounded-md border border-line bg-surface shadow-card";

export function OrderItems({ order }: { order: Order }) {
  return (
    <ul className="flex flex-col divide-y divide-line">
      {order.items.map((item) => (
        <li key={item.id} className="flex gap-4 py-4 first:pt-0">
          <Thumb src={item.imageUrl} alt={item.itemName} className="w-16" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="truncate font-semibold">{item.itemName}</span>
            <span className="text-body-sm text-ink-muted">
              {item.color} · {item.size} · {formatVnd(item.unitPrice)} × {item.quantity}
            </span>
          </div>
          <Price value={item.lineTotal} size="sm" />
        </li>
      ))}
    </ul>
  );
}

export function OrderTotals({ order }: { order: Order }) {
  return (
    <dl className="flex flex-col gap-3 text-body-sm">
      <div className="flex justify-between gap-4">
        <dt className="text-ink-muted">Tạm tính</dt>
        <dd className="tabular-nums">{formatVnd(order.subtotal)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-ink-muted">Phí giao hàng</dt>
        <dd className="tabular-nums">{formatVnd(order.shippingFee)}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
        <dt className="text-body font-semibold">Tổng cộng</dt>
        <dd>
          <Price value={order.total} size="lg" />
        </dd>
      </div>
    </dl>
  );
}

export function ShippingBlock({ order }: { order: Order }) {
  return (
    <div className="flex flex-col gap-1 text-body-sm">
      <span className="text-body font-semibold">{order.address.recipientName}</span>
      <span className="tabular-nums">{order.address.recipientPhone}</span>
      <span className="text-ink-muted">{order.address.fullAddress}</span>
      {order.note && (
        <span className="mt-2 rounded-sm bg-surface-muted px-3 py-2 text-ink-muted">
          <span className="font-semibold text-ink">Ghi chú: </span>
          {order.note}
        </span>
      )}
    </div>
  );
}

export function PaymentBlock({ order }: { order: Order }) {
  return (
    <dl className="flex flex-col gap-1.5 text-body-sm">
      <div className="flex flex-wrap gap-x-2">
        <dt className="text-ink-muted">Phương thức thanh toán:</dt>
        <dd className="font-semibold">{PAYMENT_METHOD_LABEL[order.paymentMethod]}</dd>
      </div>
      <div className="flex flex-wrap items-center gap-x-2">
        <dt className="text-ink-muted">Trạng thái thanh toán:</dt>
        <dd>
          <Badge status={order.paymentStatus} />
        </dd>
      </div>
      {order.paidAmount > 0 && order.paymentStatus !== "PAID" && order.paymentStatus !== "REFUNDED" && (
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-ink-muted">Đã nhận:</dt>
          <dd className="tabular-nums">
            <span className="font-semibold">{formatVnd(order.paidAmount)}</span>
            {order.status === "CANCELLED" || order.status === "RETURNED" ? (
              <span className="text-danger"> · cần hoàn lại</span>
            ) : (
              <span className="text-ink-muted"> · còn thiếu {formatVnd(Math.max(order.total - order.paidAmount, 0))}</span>
            )}
          </dd>
        </div>
      )}
      {order.paidAt && (
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-ink-muted">Nhận tiền lúc:</dt>
          <dd className="tabular-nums">{formatDateTime(order.paidAt)}</dd>
        </div>
      )}
    </dl>
  );
}

export function OrderTimeline({ order }: { order: Order }) {
  const items = [...order.history].reverse();
  return (
    <ol className="flex flex-col">
      {items.map((h, i) => (
        <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
          {i < items.length - 1 && <span aria-hidden className="absolute left-[5px] top-4 h-full w-px bg-line" />}
          <span aria-hidden className={cn("relative mt-1.5 size-[11px] shrink-0 rounded-full border-2", i === 0 ? "border-primary bg-primary" : "border-line-strong bg-surface")} />
          <div className="flex min-w-0 flex-col gap-0.5 text-body-sm">
            <span className={cn("font-semibold", i > 0 && "text-ink-muted")}>{STATUS_LABEL[h.toStatus]}</span>
            {h.note && <span className="text-ink-muted">{translateNote(h.note)}</span>}
            <span className="text-[12px] text-ink-muted tabular-nums">{formatDateTime(h.createdAt)}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã huỷ",
  RETURNED: "Đã trả hàng",
};

export function OrderInfo({ order }: { order: Order }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span className="text-label uppercase">Giao đến</span>
        <ShippingBlock order={order} />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-label uppercase">Thanh toán</span>
        <PaymentBlock order={order} />
      </div>
      {order.cancelReason && (
        <div className="flex flex-col gap-1 text-body-sm">
          <span className="text-label uppercase">Lý do huỷ</span>
          <span className="text-ink-muted">{translateNote(order.cancelReason)}</span>
        </div>
      )}
      <div className="flex flex-col gap-3">
        <span className="text-label uppercase">Lịch sử</span>
        <OrderTimeline order={order} />
      </div>
    </div>
  );
}

export function PageState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className={cn(card, "flex flex-col items-center gap-3 px-6 py-16 text-center")}>
      <p className="text-h2">{title}</p>
      {description && <p className="max-w-md text-ink-muted">{description}</p>}
      {action}
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex min-h-48 items-center justify-center">
      <span className="size-6 animate-spin rounded-full border-2 border-line border-t-primary" aria-label="Đang tải" />
    </div>
  );
}
