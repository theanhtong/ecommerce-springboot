import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminOrder } from "@/components/admin/admin-order";

export const instant = false;

export const metadata: Metadata = { title: "Chi tiết đơn" };

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[code]">) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/admin/orders/[code]">["params"] }) {
  const { code } = await params;
  return <AdminOrder code={code} />;
}
