import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/require-auth";
import { CartGuest } from "@/components/cart/cart-guest";
import { CartView } from "@/components/cart/cart-view";

export const instant = false;

export const metadata: Metadata = { title: "Giỏ hàng", robots: { index: false } };

export default function CartPage() {
  return (
    <RequireAuth role="CUSTOMER" guest={<CartGuest />}>
      <CartView />
    </RequireAuth>
  );
}
