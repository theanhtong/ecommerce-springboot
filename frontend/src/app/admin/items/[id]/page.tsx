import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { AdminPageHeader } from "@/components/template/admin-ui";
import { ItemForm } from "@/components/template/item-form";
import { Badge } from "@/components/ui";

export const metadata: Metadata = { title: "Sửa sản phẩm" };

export default function EditItemPage() {
  return (
    <>
      <Link href="/admin/items" className="mb-3 flex w-fit items-center gap-1 text-body-sm text-ink-muted hover:text-ink">
        <ChevronLeft aria-hidden className="size-4" />
        Sản phẩm
      </Link>
      <AdminPageHeader
        title="Áo Thun Basic"
        description="3 phân loại · tồn kho 8"
        actions={
          <>
            <Badge tone="success">Đang bán</Badge>
            <Link href="/products/ao-thun-basic" className="text-body-sm underline underline-offset-4">
              Xem trên cửa hàng
            </Link>
          </>
        }
      />
      <ItemForm mode="edit" />
    </>
  );
}
