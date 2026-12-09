import type { Metadata } from "next";
import { OrdersTable } from "@/components/admin/orders-table";

export const instant = false;

export const metadata: Metadata = { title: "Đơn hàng" };

export default function AdminOrdersPage() {
  return <OrdersTable />;
}
