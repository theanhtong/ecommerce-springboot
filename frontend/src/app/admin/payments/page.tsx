import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader, FilterTabs, Table, Td, Th } from "@/components/template/admin-ui";
import { DemoButton } from "@/components/template/demo-form";
import { Badge, type Tone } from "@/components/ui";
import { formatDateTime, MOCK_PAYMENTS } from "@/lib/mock";
import { formatVnd } from "@/lib/utils";

export const metadata: Metadata = { title: "Giao dịch" };

const RESULT: Record<string, [Tone, string]> = {
  APPLIED: ["success", "Đã khớp"],
  EXCESS: ["info", "Chuyển dư"],
  LATE: ["warning", "Đến muộn"],
  UNMATCHED: ["danger", "Chưa khớp"],
};

export default function PaymentsPage() {
  const unmatched = MOCK_PAYMENTS.filter((p) => p.result === "UNMATCHED").length;
  return (
    <>
      <AdminPageHeader title="Giao dịch" description="Tiền vào tài khoản qua webhook SePay" />
      <FilterTabs
        active={0}
        items={[
          { label: "Tất cả", count: MOCK_PAYMENTS.length },
          { label: "Chưa khớp", count: unmatched },
          { label: "Chuyển dư" },
          { label: "Đến muộn" },
        ]}
      />
      <Table>
        <thead>
          <tr>
            <Th>Mã GD</Th>
            <Th>Thời gian</Th>
            <Th>Nội dung</Th>
            <Th>Kết quả</Th>
            <Th>Đơn hàng</Th>
            <Th className="text-right">Số tiền</Th>
            <Th className="text-right">Thao tác</Th>
          </tr>
        </thead>
        <tbody>
          {MOCK_PAYMENTS.map((p) => {
            const [tone, label] = RESULT[p.result];
            return (
              <tr key={p.id} className="hover:bg-surface-muted/60">
                <Td className="font-semibold tabular-nums">{p.id}</Td>
                <Td className="text-ink-muted tabular-nums">{formatDateTime(p.transactionAt)}</Td>
                <Td className="max-w-64 truncate text-ink-muted">{p.transferContent}</Td>
                <Td>
                  <Badge tone={tone}>{label}</Badge>
                </Td>
                <Td>
                  {p.orderCode ? (
                    <Link href={`/admin/orders/${p.orderCode}`} className="tabular-nums hover:underline">
                      {p.orderCode}
                    </Link>
                  ) : (
                    <span className="text-ink-muted">—</span>
                  )}
                </Td>
                <Td className="text-right font-semibold tabular-nums">{formatVnd(p.amount)}</Td>
                <Td className="text-right">
                  {p.result === "UNMATCHED" ? (
                    <DemoButton className="cursor-pointer font-semibold underline underline-offset-4">Gán vào đơn</DemoButton>
                  ) : (
                    <span className="text-ink-muted">—</span>
                  )}
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}
