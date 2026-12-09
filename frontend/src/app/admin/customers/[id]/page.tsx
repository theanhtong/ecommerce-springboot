import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomerDetail } from "@/components/admin/customer-detail";

export const instant = false;

export const metadata: Metadata = { title: "Khách hàng" };

export default function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/admin/customers/[id]">["params"] }) {
  const { id } = await params;
  return <CustomerDetail id={Number(id)} />;
}
