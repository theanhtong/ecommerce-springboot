import Link from "next/link";
import { Check } from "lucide-react";
import { Badge, Price, type OrderStatus } from "@/components/ui";
import { formatDateTime, type MockOrder } from "@/lib/mock";
import { cn, formatVnd } from "@/lib/utils";
import { LineThumb } from "./line-thumb";

const FLOW: Array<{ status: OrderStatus; label: string }> = [
  { status: "PENDING", label: "Đặt hàng" },
  { status: "CONFIRMED", label: "Xác nhận" },
  { status: "SHIPPING", label: "Đang giao" },
  { status: "DELIVERED", label: "Đã giao" },
];

export function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === "CANCELLED" || status === "RETURNED") return null;
  const current = FLOW.findIndex((s) => s.status === status);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Tiến trình đơn hàng">
      {FLOW.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step.status} className="flex min-w-0 flex-col gap-2">
            <div className={cn("h-1 rounded-full", done ? "bg-primary" : "bg-line")} />
            <span className={cn("flex items-center gap-1 truncate text-body-sm", done ? "font-semibold text-ink" : "text-ink-muted")}>
              {done && <Check aria-hidden className="size-3.5 shrink-0" />}
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderItems({ order }: { order: MockOrder }) {
  return (
    <ul className="flex flex-col divide-y divide-line">
      {order.items.map((item) => (
        <li key={item.id} className="flex gap-4 py-4 first:pt-0">
          <LineThumb color={item.color} className="w-16" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Link href={`/products/${item.slug}`} className="truncate font-semibold hover:underline">
              {item.itemName}
            </Link>
            <span className="text-body-sm text-ink-muted">
              {item.color} · {item.size} · SL {item.quantity}
            </span>
          </div>
          <Price value={item.unitPrice * item.quantity} size="sm" />
        </li>
      ))}
    </ul>
  );
}

export function OrderTotals({ order }: { order: MockOrder }) {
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

export function OrderInfo({ order }: { order: MockOrder }) {
  return (
    <div className="flex flex-col gap-6 text-body-sm">
      <div className="flex flex-col gap-1">
        <span className="text-label uppercase">Giao đến</span>
        <span className="text-body font-semibold">
          {order.address.recipientName} · {order.address.recipientPhone}
        </span>
        <span className="text-ink-muted">{order.address.fullAddress}</span>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-label uppercase">Thanh toán</span>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{order.paymentMethod === "COD" ? "Thanh toán khi nhận hàng" : "Chuyển khoản QR"}</span>
          <Badge status={order.paymentStatus} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-label uppercase">Lịch sử</span>
        <ul className="flex flex-col gap-1.5">
          {[...order.history].reverse().map((h, i) => (
            <li key={i} className="flex justify-between gap-4">
              <span>
                <Badge status={h.toStatus} />
                {h.note && <span className="ml-2 text-ink-muted">{h.note}</span>}
              </span>
              <span className="shrink-0 text-ink-muted tabular-nums">{formatDateTime(h.createdAt)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
