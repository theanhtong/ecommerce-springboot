"use client";

import Link from "next/link";
import { ShoppingBag, User } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/providers/auth-provider";

export function HeaderActions() {
  const { status, user } = useAuth();
  const { data: cart } = useCart();
  const count = cart?.totalQuantity ?? 0;

  return (
    <div className="flex shrink-0 items-center gap-1">
      <Link
        href={status === "authenticated" ? (user?.role === "ADMIN" ? "/admin" : "/account") : "/login"}
        className="flex h-10 items-center gap-2 rounded-sm px-2 text-body-sm hover:bg-surface-muted"
        aria-label={status === "authenticated" ? "Tài khoản" : "Đăng nhập"}
      >
        <User aria-hidden className="size-5" />
        <span className="hidden max-w-32 truncate md:inline">
          {status === "loading" ? "" : status === "authenticated" ? user?.fullName : "Đăng nhập"}
        </span>
      </Link>
      {user?.role !== "ADMIN" && (
        <Link
          href="/cart"
          aria-label={`Giỏ hàng, ${count} sản phẩm`}
          className="relative flex size-10 items-center justify-center rounded-sm hover:bg-surface-muted"
        >
          <ShoppingBag aria-hidden className="size-5" />
          {count > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold leading-none text-on-primary tabular-nums">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </Link>
      )}
    </div>
  );
}
