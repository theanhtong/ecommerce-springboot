import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PaymentDemo } from "@/components/template/payment-demo";
import { OrderItems, OrderTotals } from "@/components/template/order-detail";
import { TemplateNotice } from "@/components/ui";
import { findOrder } from "@/lib/mock";

export const metadata: Metadata = { title: "Thanh toán đơn hàng" };

export default function OrderPaymentPage({ params }: PageProps<"/orders/[code]/payment">) {
  return (
    <>
      <TemplateNotice />
      <Suspense>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: { params: PageProps<"/orders/[code]/payment">["params"] }) {
  const order = findOrder((await params).code);
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 md:px-8 md:pt-14">
      <header className="mx-auto mb-10 flex max-w-xl flex-col items-center gap-3 text-center">
        <h1 className="text-h1">Thanh toán đơn hàng</h1>
        <p className="text-ink-muted">
          Mã đơn <span className="font-semibold text-ink tabular-nums">{order.code}</span>
          <br />
          Đơn sẽ tự huỷ nếu chưa thanh toán sau 30 phút.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_320px]">
        <PaymentDemo orderCode={order.code} amount={order.total} />
        <aside className="flex flex-col gap-5 self-start rounded-md border border-line bg-surface p-6 shadow-card">
          <p className="text-label uppercase">Đơn hàng</p>
          <OrderItems order={order} />
          <div className="border-t border-line pt-4">
            <OrderTotals order={order} />
          </div>
        </aside>
      </div>

      <div className="mt-10 flex justify-center">
        <Link
          href={`/orders/${order.code}`}
          className="inline-flex h-11 items-center justify-center rounded-sm border border-line-strong px-6 font-semibold hover:border-ink"
        >
          Xem chi tiết đơn hàng
        </Link>
      </div>
    </div>
  );
}
