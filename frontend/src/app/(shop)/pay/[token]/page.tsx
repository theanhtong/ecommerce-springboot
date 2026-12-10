import { Suspense } from "react";
import type { Metadata } from "next";
import { LinkPayment } from "@/components/order/link-payment";

export const instant = false;

export const metadata: Metadata = { title: "Thanh toán phần còn thiếu", robots: { index: false } };

export default function Page({ params }: PageProps<"/pay/[token]">) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 md:px-8 md:pt-14">
      <Suspense>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/pay/[token]">["params"] }) {
  const { token } = await params;
  return <LinkPayment token={token} />;
}
