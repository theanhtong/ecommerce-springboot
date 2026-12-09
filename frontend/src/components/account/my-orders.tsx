"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Package } from "lucide-react";
import { Button, Price, Thumb } from "@/components/ui";
import { FilterTabs } from "@/components/admin/admin-ui";
import { OrderStatusText, PageState, Spinner } from "@/components/order/order-parts";
import { useMyOrders, useOrderCounts } from "@/hooks/use-account";
import { errorMessage } from "@/lib/api/messages";
import type { OrderStatus } from "@/lib/api/types";
import { formatDate } from "@/lib/format";

const TABS: Array<{ value: OrderStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "Chờ xác nhận" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "SHIPPING", label: "Đang giao" },
  { value: "DELIVERED", label: "Đã giao" },
  { value: "CANCELLED", label: "Đã huỷ" },
  { value: "RETURNED", label: "Trả hàng" },
];

export function MyOrders() {
  const [status, setStatus] = useState<OrderStatus | "ALL">("ALL");
  const [page, setPage] = useState(0);
  const { data, isPending, error, isPlaceholderData } = useMyOrders(status === "ALL" ? undefined : status, page);
  const counts = useOrderCounts("/orders").data;

  return (
    <div className="flex flex-col gap-4 rounded-md border border-line bg-surface p-6 shadow-card md:p-8">
      <h2 className="text-h2">Đơn hàng</h2>
      <FilterTabs
        tabs={TABS.map((t) => ({ key: t.value, label: t.label, count: counts?.[t.value] || undefined }))}
        active={status}
        onChange={(v) => {
          setStatus(v);
          setPage(0);
        }}
      />
      {isPending ? (
        <Spinner />
      ) : !data ? (
        <PageState title="Không tải được đơn hàng" description={errorMessage(error)} />
      ) : data.content.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Package aria-hidden className="size-6" />
          </span>
          <p className="text-ink-muted">{status === "ALL" ? "Bạn chưa có đơn hàng nào." : "Không có đơn nào ở trạng thái này."}</p>
          {status === "ALL" && (
            <Link href="/" className="font-semibold text-primary underline underline-offset-4">
              Bắt đầu mua sắm
            </Link>
          )}
        </div>
      ) : (
        <>
          <ul className={`flex flex-col divide-y divide-line transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}>
            {data.content.map((o) => (
              <li key={o.code}>
                <Link href={`/account/orders/${o.code}`} className="group flex items-center gap-4 py-4">
                  <Thumb src={o.firstImageUrl} alt={o.firstItemName} className="w-14" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-semibold tabular-nums">{o.code}</span>
                      <OrderStatusText order={o} />
                    </div>
                    <span className="truncate text-body-sm text-ink-muted">
                      {o.firstItemName} · {o.totalQuantity} món · {formatDate(o.createdAt)}
                    </span>
                  </div>
                  <Price value={o.total} size="sm" className="hidden sm:inline-flex" />
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-muted group-hover:text-ink" />
                </Link>
              </li>
            ))}
          </ul>
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 border-t border-line pt-4 text-body-sm">
              <span className="text-ink-muted">
                Trang {data.page + 1} / {data.totalPages}
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                  Trước
                </Button>
                <Button size="sm" variant="secondary" disabled={data.last} onClick={() => setPage((p) => p + 1)}>
                  Sau
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
