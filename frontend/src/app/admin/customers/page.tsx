import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminPageHeader, Table, Td, Th } from "@/components/template/admin-ui";
import { Badge } from "@/components/ui";
import { formatDate, MOCK_CUSTOMERS } from "@/lib/mock";
import { formatVnd } from "@/lib/utils";

export const metadata: Metadata = { title: "Khách hàng" };

export default function CustomersPage() {
  return (
    <>
      <AdminPageHeader title="Khách hàng" description={`${MOCK_CUSTOMERS.length} khách hàng`} />
      <div className="relative mb-4 flex max-w-sm items-center">
        <Search aria-hidden className="pointer-events-none absolute left-3 size-[18px] text-ink-muted" />
        <input
          type="search"
          placeholder="Tên, email, số điện thoại"
          className="h-10 w-full rounded-sm border border-line-strong bg-surface pl-10 pr-3 text-body-sm outline-none placeholder:text-ink-muted"
        />
      </div>
      <Table>
        <thead>
          <tr>
            <Th>Khách hàng</Th>
            <Th>Số điện thoại</Th>
            <Th>Trạng thái</Th>
            <Th className="text-right">Đơn</Th>
            <Th className="text-right">Đã chi</Th>
            <Th>Tham gia</Th>
          </tr>
        </thead>
        <tbody>
          {MOCK_CUSTOMERS.map((c) => (
            <tr key={c.id} className="hover:bg-surface-muted/60">
              <Td>
                <Link href={`/admin/customers/${c.id}`} className="flex flex-col">
                  <span className="font-semibold hover:underline">{c.fullName}</span>
                  <span className="text-ink-muted">{c.email}</span>
                </Link>
              </Td>
              <Td className="tabular-nums text-ink-muted">{c.phone ?? "—"}</Td>
              <Td>
                <span className="flex gap-2">
                  {c.locked ? <Badge tone="danger">Đã khoá</Badge> : <Badge tone="success">Hoạt động</Badge>}
                  {!c.emailVerified && <Badge tone="warning">Chưa xác thực</Badge>}
                </span>
              </Td>
              <Td className="text-right tabular-nums">{c.orderCount}</Td>
              <Td className="text-right font-semibold tabular-nums">{formatVnd(c.deliveredSpent)}</Td>
              <Td className="text-ink-muted tabular-nums">{formatDate(c.createdAt)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
