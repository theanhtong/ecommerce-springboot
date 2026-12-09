import type { Metadata } from "next";
import { CartView } from "@/components/template/cart-view";
import { TemplateNotice } from "@/components/ui";

export const metadata: Metadata = { title: "Giỏ hàng" };

export default function CartPage() {
  return (
    <>
      <TemplateNotice />
      <CartView />
    </>
  );
}
