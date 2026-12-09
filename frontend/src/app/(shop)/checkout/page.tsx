import type { Metadata } from "next";
import { CheckoutView } from "@/components/template/checkout-view";
import { TemplateNotice } from "@/components/ui";

export const metadata: Metadata = { title: "Thanh toán" };

export default function CheckoutPage() {
  return (
    <>
      <TemplateNotice />
      <CheckoutView />
    </>
  );
}
