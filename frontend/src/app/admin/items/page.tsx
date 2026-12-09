import type { Metadata } from "next";
import { ItemsTable } from "@/components/admin/items-table";

export const instant = false;

export const metadata: Metadata = { title: "Sản phẩm" };

export default function AdminItemsPage() {
  return <ItemsTable />;
}
