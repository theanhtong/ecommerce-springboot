import type { Metadata } from "next";
import { PaymentsTable } from "@/components/admin/payments-table";

export const instant = false;

export const metadata: Metadata = { title: "Giao dịch" };

export default function PaymentsPage() {
  return <PaymentsTable />;
}
