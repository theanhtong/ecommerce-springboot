import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { ItemCreate } from "@/components/admin/item-create";

export const instant = false;

export const metadata: Metadata = { title: "Thêm sản phẩm" };

export default function NewItemPage() {
  return (
    <>
      <Link href="/admin/items" className="mb-3 flex w-fit items-center gap-1 text-body-sm text-ink-muted hover:text-ink">
        <ChevronLeft aria-hidden className="size-4" />
        Sản phẩm
      </Link>
      <AdminPageHeader title="Thêm sản phẩm" />
      <ItemCreate />
    </>
  );
}
