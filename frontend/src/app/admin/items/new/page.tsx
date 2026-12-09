import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { AdminPageHeader } from "@/components/template/admin-ui";
import { ItemForm } from "@/components/template/item-form";

export const metadata: Metadata = { title: "Thêm sản phẩm" };

export default function NewItemPage() {
  return (
    <>
      <Link href="/admin/items" className="mb-3 flex w-fit items-center gap-1 text-body-sm text-ink-muted hover:text-ink">
        <ChevronLeft aria-hidden className="size-4" />
        Sản phẩm
      </Link>
      <AdminPageHeader title="Thêm sản phẩm" />
      <ItemForm mode="new" />
    </>
  );
}
