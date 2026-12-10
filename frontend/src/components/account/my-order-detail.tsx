"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Button, Textarea, toast } from "@/components/ui";
import {
  card,
  OrderItems,
  OrderStatusText,
  OrderTimeline,
  OrderTotals,
  PageState,
  PaymentBlock,
  ShippingBlock,
  Spinner,
} from "@/components/order/order-parts";
import { useCancelOrder, useOrder } from "@/hooks/use-account";
import { errorMessage } from "@/lib/api/messages";
import { formatDateTime } from "@/lib/format";
import { translateNote } from "@/lib/order-notes";
import { cn, formatVnd } from "@/lib/utils";

export function MyOrderDetail({ code }: { code: string }) {
  const { data: order, isPending, error } = useOrder(code);
  const cancel = useCancelOrder(code);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");

  if (isPending) return <Spinner />;
  if (!order)
    return (
      <PageState
        title="Không tải được đơn hàng"
        description={errorMessage(error)}
      />
    );

  const needsPayment =
    order.paymentMethod === "BANK_QR" &&
    order.paymentStatus === "UNPAID" &&
    order.status === "PENDING";
  const closed = order.status === "CANCELLED" || order.status === "RETURNED";
  const quantity = order.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-4">
        <Link
          href="/account/orders"
          className="flex w-fit items-center gap-1 text-body-sm text-ink-muted hover:text-ink"
        >
          <ChevronLeft aria-hidden className="size-4" />
          Đơn hàng của tôi
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-h2 tabular-nums">{order.code}</h2>
              <OrderStatusText order={order} />
            </div>
            <span className="text-body-sm text-ink-muted">
              Đặt lúc {formatDateTime(order.createdAt)} · {quantity} sản phẩm ·{" "}
              {formatVnd(order.total)}
            </span>
          </div>
          {order.status === "PENDING" && !order.cancellable && order.paidAmount > 0 && (
            <p className="text-body-sm text-ink-muted">Shop đã nhận một phần tiền nên đơn không tự huỷ được. Liên hệ shop nếu muốn huỷ.</p>
          )}
          {(needsPayment || order.cancellable) && !cancelling && (
            <div className="flex flex-wrap gap-3">
              {order.cancellable && (
                <Button variant="secondary" onClick={() => setCancelling(true)}>
                  Huỷ đơn
                </Button>
              )}
              {needsPayment && (
                <Link
                  href={`/orders/${order.code}/payment`}
                  className="inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover"
                >
                  Thanh toán ngay
                </Link>
              )}
            </div>
          )}
        </div>

        {closed && (
          <p className="text-body-sm text-ink-muted">
            {order.status === "CANCELLED" ? "Lý do huỷ" : "Lý do trả hàng"}:{" "}
            {order.cancelReason
              ? translateNote(order.cancelReason)
              : "Không có"}
          </p>
        )}

        {needsPayment && !cancelling && (
          <p className="text-body-sm text-ink-muted">
            Đơn đang chờ chuyển khoản {formatVnd(order.total)}. Đơn sẽ tự huỷ
            nếu không nhận được tiền đúng hạn.
          </p>
        )}

        {cancelling && (
          <div className={cn(card, "flex flex-col gap-3 p-5")}>
            <p className="font-semibold">Huỷ đơn {order.code}?</p>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              maxLength={255}
              placeholder="Lý do huỷ (không bắt buộc)"
            />
            <div className="flex gap-3">
              <Button
                variant="danger"
                loading={cancel.isPending}
                onClick={() =>
                  cancel.mutate(reason.trim(), {
                    onSuccess: () => {
                      setCancelling(false);
                      toast.success("Đã huỷ đơn hàng");
                    },
                    onError: (err) => toast.error(errorMessage(err)),
                  })
                }
              >
                Xác nhận huỷ
              </Button>
              <Button variant="secondary" onClick={() => setCancelling(false)}>
                Giữ đơn
              </Button>
            </div>
          </div>
        )}
      </header>

      <article className={cn(card, "flex flex-col divide-y divide-line")}>
        <section className="flex flex-col gap-5 p-6 md:px-8">
          <h3 className="text-label uppercase">Sản phẩm</h3>
          <OrderItems order={order} />
          <div className="border-t border-line pt-4">
            <OrderTotals order={order} />
          </div>
        </section>

        <section className="grid gap-8 p-6 sm:grid-cols-2 md:px-8 md:pb-8">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <h3 className="text-label uppercase">Giao đến</h3>
              <ShippingBlock order={order} />
            </div>
            <div className="flex flex-col gap-3">
              <h3 className="text-label uppercase">Thanh toán</h3>
              <PaymentBlock order={order} />
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <h3 className="text-label uppercase">Lịch sử đơn hàng</h3>
            <OrderTimeline order={order} />
          </div>
        </section>
      </article>
    </div>
  );
}
