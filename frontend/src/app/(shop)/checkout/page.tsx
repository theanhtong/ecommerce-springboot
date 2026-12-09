import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/require-auth";
import { CartGuest } from "@/components/cart/cart-guest";
import { CheckoutView } from "@/components/checkout/checkout-view";

export const instant = false;

export const metadata: Metadata = { title: "Thanh toán", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-10 md:px-8 md:pt-14">
      <h1 className="mb-8 text-h1 md:text-display">Thanh toán</h1>
      <RequireAuth role="CUSTOMER" guest={<CartGuest />}>
        <CheckoutView />
      </RequireAuth>
    </div>
  );
}
