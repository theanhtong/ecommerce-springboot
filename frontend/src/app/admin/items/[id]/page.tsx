import { Suspense } from "react";
import type { Metadata } from "next";
import { ItemEdit } from "@/components/admin/item-edit";

export const instant = false;

export const metadata: Metadata = { title: "Sửa sản phẩm" };

export default function EditItemPage({ params }: PageProps<"/admin/items/[id]">) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/admin/items/[id]">["params"] }) {
  const { id } = await params;
  return <ItemEdit id={Number(id)} />;
}
