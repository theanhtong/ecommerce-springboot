import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, Clock } from "lucide-react";
import { OrderInfo, OrderItems, OrderProgress, OrderTotals } from "@/components/template/order-detail";
import { TemplateNotice } from "@/components/ui";
import { findOrder, formatDateTime } from "@/lib/mock";
import { formatVnd } from "@/lib/utils";

export const metadata: Metadata = { title: "Đơn hàng" };

const card = "rounded-md border border-line bg-surface p-6 shadow-card";

export default function OrderPage({ params }: PageProps<"/orders/[code]">) {
  return (
    <>
      <TemplateNotice />
      <Suspense>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: { params: PageProps<"/orders/[code]">["params"] }) {
  const order = findOrder((await params).code);
  const awaitingTransfer = order.paymentMethod === "BANK_QR" && order.paymentStatus === "UNPAID" && order.status === "PENDING";

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 md:px-8 md:pt-14">
      <header className="mx-auto mb-10 flex max-w-xl flex-col items-center gap-3 text-center">
        {awaitingTransfer ? (
          <Clock aria-hidden strokeWidth={1.5} className="size-12 text-warning" />
        ) : (
          <CircleCheck aria-hidden strokeWidth={1.5} className="size-12 text-success" />
        )}
        <h1 className="text-h1">{awaitingTransfer ? "Đơn hàng đang chờ thanh toán" : "Cảm ơn bạn đã đặt hàng!"}</h1>
        <p className="text-ink-muted">
          Mã đơn <span className="font-semibold text-ink tabular-nums">{order.code}</span> · {formatDateTime(order.createdAt)}
          <br />
          Chúng tôi đã gửi email xác nhận cho bạn.
        </p>
      </header>

      {awaitingTransfer && (
        <div className={`${card} mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
          <div className="flex flex-col gap-1">
            <span className="font-semibold">Chuyển khoản {formatVnd(order.total)} để hoàn tất đơn</span>
            <span className="text-body-sm text-ink-muted">Đơn sẽ tự huỷ nếu chưa nhận được tiền sau 30 phút.</span>
          </div>
          <Link
            href={`/orders/${order.code}/payment`}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-sm bg-primary px-6 font-semibold text-on-primary"
          >
            Thanh toán ngay
          </Link>
        </div>
      )}

      <div className={`${card} mb-6`}>
        <OrderProgress status={order.status} />
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_320px]">
        <section className={`${card} flex flex-col gap-5`}>
          <p className="text-label uppercase">Sản phẩm</p>
          <OrderItems order={order} />
          <div className="border-t border-line pt-4">
            <OrderTotals order={order} />
          </div>
        </section>
        <aside className={`${card} self-start`}>
          <OrderInfo order={order} />
        </aside>
      </div>

      <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/" className="inline-flex h-11 items-center justify-center rounded-sm bg-primary px-6 font-semibold text-on-primary">
          Tiếp tục mua sắm
        </Link>
        <Link
          href="/account/orders"
          className="inline-flex h-11 items-center justify-center rounded-sm border border-line-strong px-6 font-semibold hover:border-ink"
        >
          Đơn hàng của tôi
        </Link>
      </div>
    </div>
  );
}
