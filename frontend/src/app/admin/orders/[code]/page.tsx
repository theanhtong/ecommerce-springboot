import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { AdminOrderActions } from "@/components/template/admin-order-actions";
import { AdminPageHeader, Panel } from "@/components/template/admin-ui";
import { OrderInfo, OrderItems, OrderTotals } from "@/components/template/order-detail";
import { Badge } from "@/components/ui";
import { findOrder, formatDateTime, MOCK_PAYMENTS } from "@/lib/mock";
import { formatVnd } from "@/lib/utils";

export const metadata: Metadata = { title: "Chi tiết đơn" };

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[code]">) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/admin/orders/[code]">["params"] }) {
  const order = findOrder((await params).code);
  const payments = MOCK_PAYMENTS.filter((p) => p.orderCode === order.code);
  return (
    <>
      <Link href="/admin/orders" className="mb-3 flex w-fit items-center gap-1 text-body-sm text-ink-muted hover:text-ink">
        <ChevronLeft aria-hidden className="size-4" />
        Đơn hàng
      </Link>
      <AdminPageHeader
        title={order.code}
        description={`${order.customerEmail} · ${formatDateTime(order.createdAt)}`}
        actions={
          <>
            <Badge status={order.status} />
            <Badge status={order.paymentStatus} />
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="Sản phẩm" action={<button type="button" className="text-body-sm underline underline-offset-4">Sửa món</button>}>
            <OrderItems order={order} />
            <div className="border-t border-line pt-4">
              <OrderTotals order={order} />
            </div>
          </Panel>
          <Panel title="Giao dịch thanh toán">
            {payments.length === 0 ? (
              <p className="text-body-sm text-ink-muted">Chưa có giao dịch nào khớp với đơn này.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 py-3 text-body-sm">
                    <span className="font-semibold tabular-nums">#{p.id}</span>
                    <span className="text-ink-muted">{p.gateway}</span>
                    <span className="min-w-0 flex-1 truncate text-ink-muted">{p.transferContent}</span>
                    <Badge tone={p.result === "APPLIED" ? "success" : "warning"}>{p.result}</Badge>
                    <span className="font-semibold tabular-nums">{formatVnd(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
        <div className="flex flex-col gap-6">
          <Panel title="Xử lý đơn">
            <AdminOrderActions order={order} />
          </Panel>
          <Panel title="Thông tin">
            <OrderInfo order={order} />
          </Panel>
        </div>
      </div>
    </>
  );
}
