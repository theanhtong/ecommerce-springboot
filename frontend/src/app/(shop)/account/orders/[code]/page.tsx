import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { DemoButton } from "@/components/template/demo-form";
import { OrderInfo, OrderItems, OrderProgress, OrderTotals } from "@/components/template/order-detail";
import { Badge } from "@/components/ui";
import { findOrder, formatDateTime } from "@/lib/mock";

export const metadata: Metadata = { title: "Chi tiết đơn hàng" };

export default function MyOrderPage({ params }: PageProps<"/account/orders/[code]">) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/account/orders/[code]">["params"] }) {
  const order = findOrder((await params).code);
  const needsPayment = order.paymentMethod === "BANK_QR" && order.paymentStatus === "UNPAID" && order.status === "PENDING";
  return (
    <div className="flex flex-col gap-8 rounded-md border border-line bg-surface shadow-card p-6 md:p-8">
      <div className="flex flex-col gap-3">
        <Link href="/account/orders" className="flex w-fit items-center gap-1 text-body-sm text-ink-muted hover:text-ink">
          <ChevronLeft aria-hidden className="size-4" />
          Đơn hàng
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-h2 tabular-nums">{order.code}</h2>
            <span className="text-body-sm text-ink-muted">Đặt lúc {formatDateTime(order.createdAt)}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge status={order.status} />
            <Badge status={order.paymentStatus} />
          </div>
        </div>
      </div>

      <OrderProgress status={order.status} />

      {(needsPayment || order.cancellable) && (
        <div className="flex flex-wrap gap-3">
          {needsPayment && (
            <Link href={`/orders/${order.code}/payment`} className="inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary">
              Thanh toán ngay
            </Link>
          )}
          {order.cancellable && (
            <DemoButton className="inline-flex h-11 cursor-pointer items-center rounded-sm border border-line-strong px-6 font-semibold hover:border-ink">
              Huỷ đơn
            </DemoButton>
          )}
        </div>
      )}

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-12">
        <div className="flex flex-col gap-5">
          <p className="text-label uppercase">Sản phẩm</p>
          <OrderItems order={order} />
          <div className="border-t border-line pt-4">
            <OrderTotals order={order} />
          </div>
        </div>
        <OrderInfo order={order} />
      </div>
    </div>
  );
}
