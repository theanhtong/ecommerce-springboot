"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Badge, Button, confirm, linkButtonClass, toast } from "@/components/ui";
import { columnHelper, DataTable } from "./data-table";
import { card, PageState, Spinner } from "@/components/order/order-parts";
import { useAdminCustomer } from "@/hooks/use-admin";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/messages";
import type { CustomerDetail as CustomerDetailData, CustomerSummary } from "@/lib/api/types";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn, formatVnd } from "@/lib/utils";

type RecentOrder = CustomerDetailData["recentOrders"][number];

const recentColumns = (() => {
  const h = columnHelper<RecentOrder>();
  return h.columns([
    h.accessor("code", { header: "Mã đơn", meta: { className: "font-semibold tabular-nums" } }),
    h.accessor("status", { header: "Trạng thái", cell: (c) => <Badge status={c.getValue()} /> }),
    h.accessor("paymentStatus", { header: "Thanh toán", cell: (c) => <Badge status={c.getValue()} /> }),
    h.accessor("createdAt", { header: "Thời gian", cell: (c) => formatDateTime(c.getValue()), meta: { className: "text-ink-muted tabular-nums" } }),
    h.accessor("total", { header: "Tổng tiền", cell: (c) => formatVnd(c.getValue()), meta: { align: "right", className: "font-semibold tabular-nums" } }),
    h.display({
      id: "actions",
      header: "Thao tác",
      cell: (c) => (
        <Link href={`/admin/orders/${c.row.original.code}`} className={linkButtonClass()}>
          Xem
        </Link>
      ),
      meta: { align: "right" },
    }),
  ]);
})();

export function CustomerDetail({ id }: { id: number }) {
  const qc = useQueryClient();
  const { data, isPending, error } = useAdminCustomer(id);
  const [pending, setPending] = useState(false);

  if (isPending) return <Spinner />;
  if (!data) return <PageState title="Không tải được khách hàng" description={errorMessage(error)} />;
  const c = data.customer;

  const toggleLock = async () => {
    const locking = !c.locked;
    if (locking && !(await confirm({ title: `Khoá tài khoản ${c.email}?`, description: "Khách sẽ bị đăng xuất và không đăng nhập được nữa.", confirmText: "Khoá", danger: true }))) return;
    setPending(true);
    try {
      const updated = await api<CustomerSummary>(`/admin/customers/${id}/lock`, { method: "PATCH", body: { locked: locking } });
      qc.setQueryData(["admin", "customer", id], { ...data, customer: updated });
      void qc.invalidateQueries({ queryKey: ["admin", "customers"] });
      toast.success(locking ? "Đã khoá tài khoản" : "Đã mở khoá tài khoản");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <Link href="/admin/customers" className="flex w-fit items-center gap-1 text-body-sm text-ink-muted hover:text-ink">
        <ChevronLeft aria-hidden className="size-4" />
        Khách hàng
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-h1">{c.fullName}</h1>
        <Button size="sm" variant="secondary" loading={pending} onClick={toggleLock} className={c.locked ? undefined : "text-danger"}>
          {c.locked ? "Mở khoá tài khoản" : "Khoá tài khoản"}
        </Button>
      </header>

      <section className={cn(card, "overflow-hidden")}>
        <h2 className="border-b border-line px-6 py-4 font-semibold">Thông tin</h2>
        <table className="w-full text-left text-body-sm">
          <tbody className="divide-y divide-line">
            {[
              ["Email", <>{c.email}{!c.emailVerified && <span className="ml-2 font-semibold text-warning">Chưa xác thực</span>}</>],
              ["Số điện thoại", c.phone ?? "Chưa có"],
              ["Sổ địa chỉ", `${data.addressCount} địa chỉ`],
              ["Trạng thái", c.locked ? <span className="font-semibold text-danger">Đã khoá{c.lockedAt ? ` từ ${formatDateTime(c.lockedAt)}` : ""}</span> : <span className="font-semibold text-success">Hoạt động</span>],
              ["Tham gia", formatDate(c.createdAt)],
              ["Số đơn", `${c.orderCount} đơn`],
              ["Đã chi", <><span className="font-semibold">{formatVnd(c.deliveredSpent)}</span><span className="ml-2 text-ink-muted">tính trên đơn đã giao</span></>],
            ].map(([label, value]) => (
              <tr key={String(label)}>
                <th scope="row" className="w-48 px-6 py-3 font-normal text-ink-muted">
                  {label}
                </th>
                <td className="px-6 py-3 tabular-nums">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Đơn hàng gần đây</h2>
        <DataTable columns={recentColumns} data={data.recentOrders} getRowId={(o) => o.code} empty="Khách chưa có đơn hàng nào." />
      </section>
    </div>
  );
}
