import Link from "next/link";
import { AdminPageHeader, Panel, StatTile, Table, Td, Th } from "@/components/template/admin-ui";
import { Badge, type OrderStatus } from "@/components/ui";
import { formatDateTime, MOCK_ORDERS, MOCK_STATS } from "@/lib/mock";
import { formatVnd } from "@/lib/utils";

const STATUS_ORDER: OrderStatus[] = ["PENDING", "CONFIRMED", "SHIPPING", "DELIVERED", "CANCELLED", "RETURNED"];

export default function AdminDashboard() {
  const s = MOCK_STATS;
  const maxRevenue = Math.max(...s.daily.map((d) => d.revenue));
  return (
    <>
      <AdminPageHeader title="Tổng quan" description="7 ngày gần nhất · 03/12 – 09/12/2026" />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile label="Doanh thu đã giao" value={formatVnd(s.deliveredRevenue)} note="Chỉ tính đơn DELIVERED" />
        <StatTile label="Đơn hàng" value={String(s.totalOrders)} note={`${s.ordersByStatus.PENDING} đơn chờ xác nhận`} />
        <StatTile label="Giá trị đơn đang mở" value={formatVnd(s.openOrderValue)} note="Chờ xác nhận, đã xác nhận, đang giao" />
        <StatTile label="Khách hàng mới" value={String(s.newCustomers)} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Doanh thu theo ngày">
          <div className="flex h-56 items-end gap-3 border-b border-line pb-px" role="img" aria-label="Biểu đồ doanh thu 7 ngày">
            {s.daily.map((d) => (
              <div key={d.date} className="group relative flex h-full min-w-0 flex-1 flex-col justify-end">
                <div
                  className="w-full rounded-t-[4px] bg-primary transition-opacity group-hover:opacity-80"
                  style={{ height: `${Math.max(2, (d.revenue / maxRevenue) * 100)}%` }}
                />
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-sm border border-line bg-surface px-3 py-2 text-body-sm shadow-card group-hover:block">
                  <p className="font-semibold">{d.date}</p>
                  <p className="tabular-nums">{formatVnd(d.revenue)}</p>
                  <p className="text-ink-muted tabular-nums">{d.orders} đơn</p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            {s.daily.map((d) => (
              <span key={d.date} className="min-w-0 flex-1 text-center text-body-sm text-ink-muted tabular-nums">
                {d.date}
              </span>
            ))}
          </div>
        </Panel>

        <Panel title="Đơn theo trạng thái">
          <ul className="flex flex-col divide-y divide-line">
            {STATUS_ORDER.map((st) => (
              <li key={st} className="flex h-11 items-center justify-between gap-4">
                <Badge status={st} />
                <span className="font-semibold tabular-nums">{s.ordersByStatus[st]}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Bán chạy">
          <ul className="flex flex-col divide-y divide-line">
            {s.topItems.map((t, i) => (
              <li key={t.itemName} className="flex h-12 items-center gap-3">
                <span className="w-5 text-ink-muted tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{t.itemName}</span>
                <span className="text-body-sm text-ink-muted tabular-nums">{t.quantitySold} đã bán</span>
                <span className="w-28 text-right text-body-sm font-semibold tabular-nums">{formatVnd(t.revenue)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Sắp hết hàng" action={<Link href="/admin/items" className="text-body-sm underline underline-offset-4">Nhập kho</Link>}>
          <ul className="flex flex-col divide-y divide-line">
            {s.lowStock.map((l) => (
              <li key={l.sku} className="flex h-12 items-center gap-3">
                <span className="min-w-0 flex-1 truncate font-semibold">{l.itemName}</span>
                <span className="text-body-sm text-ink-muted">
                  {l.color} · {l.size}
                </span>
                <Badge tone={l.quantity <= 1 ? "danger" : "warning"}>Còn {l.quantity}</Badge>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-h2">Đơn mới nhất</h2>
          <Link href="/admin/orders" className="text-body-sm underline underline-offset-4">
            Xem tất cả
          </Link>
        </div>
        <Table>
          <thead>
            <tr>
              <Th>Mã đơn</Th>
              <Th>Khách hàng</Th>
              <Th>Trạng thái</Th>
              <Th>Thanh toán</Th>
              <Th className="text-right">Tổng tiền</Th>
              <Th>Thời gian</Th>
            </tr>
          </thead>
          <tbody>
            {MOCK_ORDERS.slice(0, 4).map((o) => (
              <tr key={o.code} className="hover:bg-surface-muted/60">
                <Td>
                  <Link href={`/admin/orders/${o.code}`} className="font-semibold tabular-nums hover:underline">
                    {o.code}
                  </Link>
                </Td>
                <Td className="text-ink-muted">{o.customerEmail}</Td>
                <Td>
                  <Badge status={o.status} />
                </Td>
                <Td>
                  <Badge status={o.paymentStatus} />
                </Td>
                <Td className="text-right font-semibold tabular-nums">{formatVnd(o.total)}</Td>
                <Td className="text-ink-muted tabular-nums">{formatDateTime(o.createdAt)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </>
  );
}
