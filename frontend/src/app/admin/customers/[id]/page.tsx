import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { AdminPageHeader, Panel, StatTile } from "@/components/template/admin-ui";
import { DemoButton } from "@/components/template/demo-form";
import { Badge } from "@/components/ui";
import { formatDate, formatDateTime, MOCK_CUSTOMERS, MOCK_ORDERS } from "@/lib/mock";
import { formatVnd } from "@/lib/utils";

export const metadata: Metadata = { title: "Khách hàng" };

export default function CustomerPage() {
  const c = MOCK_CUSTOMERS[0];
  const orders = MOCK_ORDERS.filter((o) => o.customerEmail === c.email);
  return (
    <>
      <Link href="/admin/customers" className="mb-3 flex w-fit items-center gap-1 text-body-sm text-ink-muted hover:text-ink">
        <ChevronLeft aria-hidden className="size-4" />
        Khách hàng
      </Link>
      <AdminPageHeader
        title={c.fullName}
        description={`${c.email} · tham gia ${formatDate(c.createdAt)}`}
        actions={
          <DemoButton className="inline-flex h-11 cursor-pointer items-center rounded-sm border border-line-strong px-6 font-semibold text-danger hover:border-danger">
            Khoá tài khoản
          </DemoButton>
        }
      />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile label="Số đơn" value={String(c.orderCount)} />
        <StatTile label="Đã chi" value={formatVnd(c.deliveredSpent)} note="Đơn đã giao" />
        <StatTile label="Email" value={c.emailVerified ? "Đã xác thực" : "Chưa xác thực"} />
        <StatTile label="Trạng thái" value={c.locked ? "Đã khoá" : "Hoạt động"} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title="Đơn hàng">
          <ul className="flex flex-col divide-y divide-line">
            {orders.map((o) => (
              <li key={o.code} className="flex flex-wrap items-center gap-3 py-3 text-body-sm">
                <Link href={`/admin/orders/${o.code}`} className="font-semibold tabular-nums hover:underline">
                  {o.code}
                </Link>
                <Badge status={o.status} />
                <span className="min-w-0 flex-1 text-ink-muted tabular-nums">{formatDateTime(o.createdAt)}</span>
                <span className="font-semibold tabular-nums">{formatVnd(o.total)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Liên hệ" className="xl:self-start">
          <dl className="flex flex-col gap-3 text-body-sm">
            <div className="flex flex-col">
              <dt className="text-ink-muted">Email</dt>
              <dd className="font-semibold">{c.email}</dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-ink-muted">Số điện thoại</dt>
              <dd className="font-semibold tabular-nums">{c.phone}</dd>
            </div>
          </dl>
        </Panel>
      </div>
    </>
  );
}
