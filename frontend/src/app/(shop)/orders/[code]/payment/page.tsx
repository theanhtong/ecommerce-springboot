import { Suspense } from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/require-auth";
import { OrderPayment } from "@/components/order/order-payment";

export const instant = false;

export const metadata: Metadata = { title: "Thanh toán đơn hàng", robots: { index: false } };

export default function Page({ params }: PageProps<"/orders/[code]/payment">) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 md:px-8 md:pt-14">
      <Suspense>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/orders/[code]/payment">["params"] }) {
  const { code } = await params;
  return (
    <RequireAuth role="CUSTOMER">
      <OrderPayment code={code} />
    </RequireAuth>
  );
}
