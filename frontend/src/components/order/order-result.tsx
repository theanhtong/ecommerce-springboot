"use client";

import Link from "next/link";
import { CircleCheck, CircleX, Clock } from "lucide-react";
import { useOrder } from "@/hooks/use-account";
import { ApiError } from "@/lib/api/errors";
import { errorMessage } from "@/lib/api/messages";
import { formatDateTime } from "@/lib/format";
import { cn, formatVnd } from "@/lib/utils";
import { card, OrderItems, OrderTotals, PageState, PaymentBlock, ShippingBlock, Spinner } from "./order-parts";

const primaryBtn = "inline-flex h-11 shrink-0 items-center justify-center rounded-sm bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover";
const secondaryBtn = "inline-flex h-11 items-center justify-center rounded-sm border border-line-strong px-6 font-semibold hover:border-ink";

export function OrderResult({ code }: { code: string }) {
  const { data: order, isPending, error, refetch } = useOrder(code);
  if (isPending) return <Spinner />;
  if (!order) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <PageState
        title={notFound ? "Không tìm thấy đơn hàng" : "Không tải được đơn hàng"}
        description={notFound ? `Không có đơn ${code} trong tài khoản của bạn.` : errorMessage(error)}
        action={
          notFound ? (
            <Link href="/account/orders" className={cn(primaryBtn, "mt-2")}>Đơn hàng của tôi</Link>
          ) : (
            <button type="button" onClick={() => refetch()} className={cn(primaryBtn, "mt-2 cursor-pointer")}>Thử lại</button>
          )
        }
      />
    );
  }

  const awaiting = order.paymentMethod === "BANK_QR" && order.paymentStatus === "UNPAID" && order.status === "PENDING";
  const cancelled = order.status === "CANCELLED";
  const Icon = cancelled ? CircleX : awaiting ? Clock : CircleCheck;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <header className="flex flex-col items-center gap-3 text-center">
        <Icon aria-hidden strokeWidth={1.5} className={cn("size-10", cancelled ? "text-danger" : awaiting ? "text-warning" : "text-success")} />
        <h1 className="text-h1">
          {cancelled ? "Đơn hàng đã huỷ" : awaiting ? "Chờ thanh toán" : "Đặt hàng thành công"}
        </h1>
        <p className="text-ink-muted">
          {awaiting
            ? `Chuyển khoản ${formatVnd(order.total)} để hoàn tất đơn. Đơn sẽ tự huỷ nếu chưa nhận được tiền đúng hạn.`
            : cancelled
              ? "Đơn này đã được huỷ."
              : "Cảm ơn bạn! Chúng tôi đã gửi email xác nhận và sẽ sớm liên hệ giao hàng."}
        </p>
        {awaiting && (
          <Link href={`/orders/${order.code}/payment`} className={cn(primaryBtn, "mt-2")}>
            Thanh toán {formatVnd(order.total)}
          </Link>
        )}
      </header>

      <section className={cn(card, "flex flex-col gap-6 p-6 md:p-8")}>
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-4">
          <span className="font-semibold tabular-nums">Đơn {order.code}</span>
          <span className="text-body-sm text-ink-muted tabular-nums">{formatDateTime(order.createdAt)}</span>
        </div>
        <OrderItems order={order} />
        <div className="border-t border-line pt-4">
          <OrderTotals order={order} />
        </div>
        <div className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span className="text-label uppercase">Giao đến</span>
            <ShippingBlock order={order} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-label uppercase">Thanh toán</span>
            <PaymentBlock order={order} />
          </div>
        </div>
      </section>

      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <Link href={`/account/orders/${order.code}`} className={secondaryBtn}>
          Xem chi tiết đơn
        </Link>
        <Link href="/" className={awaiting ? secondaryBtn : primaryBtn}>
          Tiếp tục mua sắm
        </Link>
      </div>
    </div>
  );
}
