import { Suspense } from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/require-auth";
import { OrderResult } from "@/components/order/order-result";

export const instant = false;

export const metadata: Metadata = { title: "Đơn hàng", robots: { index: false } };

export default function Page({ params }: PageProps<"/orders/[code]">) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 md:px-8 md:pt-14">
      <Suspense>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/orders/[code]">["params"] }) {
  const { code } = await params;
  return (
    <RequireAuth role="CUSTOMER">
      <OrderResult code={code} />
    </RequireAuth>
  );
}
