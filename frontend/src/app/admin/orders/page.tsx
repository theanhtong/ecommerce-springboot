import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminPageHeader, FilterTabs, Table, Td, Th } from "@/components/template/admin-ui";
import { Badge } from "@/components/ui";
import { formatDateTime, MOCK_ORDERS, MOCK_STATS } from "@/lib/mock";
import { formatVnd } from "@/lib/utils";

export const metadata: Metadata = { title: "Đơn hàng" };

export default function AdminOrdersPage() {
  const by = MOCK_STATS.ordersByStatus;
  return (
    <>
      <AdminPageHeader title="Đơn hàng" description={`${MOCK_STATS.totalOrders} đơn`} />
      <FilterTabs
        active={0}
        items={[
          { label: "Tất cả", count: MOCK_STATS.totalOrders },
          { label: "Chờ xác nhận", count: by.PENDING },
          { label: "Đã xác nhận", count: by.CONFIRMED },
          { label: "Đang giao", count: by.SHIPPING },
          { label: "Đã giao", count: by.DELIVERED },
          { label: "Đã huỷ", count: by.CANCELLED },
        ]}
      />
      <div className="relative mb-4 flex max-w-sm items-center">
        <Search aria-hidden className="pointer-events-none absolute left-3 size-[18px] text-ink-muted" />
        <input
          type="search"
          placeholder="Mã đơn, email, số điện thoại"
          className="h-10 w-full rounded-sm border border-line-strong bg-surface pl-10 pr-3 text-body-sm outline-none placeholder:text-ink-muted"
        />
      </div>
      <Table>
        <thead>
          <tr>
            <Th>Mã đơn</Th>
            <Th>Người nhận</Th>
            <Th>Trạng thái</Th>
            <Th>Thanh toán</Th>
            <Th className="text-right">SL</Th>
            <Th className="text-right">Tổng tiền</Th>
            <Th>Thời gian</Th>
          </tr>
        </thead>
        <tbody>
          {MOCK_ORDERS.map((o) => (
            <tr key={o.code} className="hover:bg-surface-muted/60">
              <Td>
                <Link href={`/admin/orders/${o.code}`} className="font-semibold tabular-nums hover:underline">
                  {o.code}
                </Link>
              </Td>
              <Td>
                <span className="flex flex-col">
                  <span>{o.address.recipientName}</span>
                  <span className="text-ink-muted">{o.customerEmail}</span>
                </span>
              </Td>
              <Td>
                <Badge status={o.status} />
              </Td>
              <Td>
                <span className="flex items-center gap-2">
                  <Badge status={o.paymentStatus} />
                  <span className="text-ink-muted">{o.paymentMethod === "COD" ? "COD" : "QR"}</span>
                </span>
              </Td>
              <Td className="text-right tabular-nums">{o.items.reduce((s, i) => s + i.quantity, 0)}</Td>
              <Td className="text-right font-semibold tabular-nums">{formatVnd(o.total)}</Td>
              <Td className="text-ink-muted tabular-nums">{formatDateTime(o.createdAt)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <p className="mt-4 text-body-sm text-ink-muted">Hiển thị 1–5 trên {MOCK_STATS.totalOrders} đơn</p>
    </>
  );
}
