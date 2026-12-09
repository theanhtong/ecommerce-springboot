import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { LineThumb } from "@/components/template/line-thumb";
import { Badge, Price } from "@/components/ui";
import { formatDate, MOCK_ORDERS } from "@/lib/mock";

export const metadata: Metadata = { title: "Đơn hàng của tôi" };

export default function MyOrdersPage() {
  return (
    <div className="flex flex-col gap-4 rounded-md border border-line bg-surface shadow-card p-6 md:p-8">
      <h2 className="text-h2">Đơn hàng</h2>
      <ul className="-mb-4 flex flex-col divide-y divide-line">
        {MOCK_ORDERS.map((o) => {
          const qty = o.items.reduce((s, i) => s + i.quantity, 0);
          return (
            <li key={o.code}>
              <Link href={`/account/orders/${o.code}`} className="group flex items-center gap-4 py-4">
                <LineThumb color={o.items[0].color} className="w-14" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold tabular-nums">{o.code}</span>
                    <Badge status={o.status} />
                    <Badge status={o.paymentStatus} />
                  </div>
                  <span className="truncate text-body-sm text-ink-muted">
                    {o.items[0].itemName}
                    {o.items.length > 1 && ` và ${o.items.length - 1} sản phẩm khác`} · {qty} món · {formatDate(o.createdAt)}
                  </span>
                </div>
                <Price value={o.total} size="sm" className="hidden sm:inline-flex" />
                <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-muted group-hover:text-ink" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
