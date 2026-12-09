import type { Metadata } from "next";
import { CustomersTable } from "@/components/admin/customers-table";

export const instant = false;

export const metadata: Metadata = { title: "Khách hàng" };

export default function CustomersPage() {
  return <CustomersTable />;
}
