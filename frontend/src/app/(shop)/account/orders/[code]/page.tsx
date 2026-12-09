import { Suspense } from "react";
import type { Metadata } from "next";
import { MyOrderDetail } from "@/components/account/my-order-detail";

export const instant = false;

export const metadata: Metadata = { title: "Chi tiết đơn hàng" };

export default function MyOrderPage({ params }: PageProps<"/account/orders/[code]">) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/account/orders/[code]">["params"] }) {
  const { code } = await params;
  return <MyOrderDetail code={code} />;
}
