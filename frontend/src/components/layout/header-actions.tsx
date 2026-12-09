"use client";

import Link from "next/link";
import { Package, ShoppingBag, User, type LucideIcon } from "lucide-react";
import { useOrderCounts } from "@/hooks/use-account";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/providers/auth-provider";

export function HeaderActions() {
  const { status, user } = useAuth();
  const { data: cart } = useCart();
  const count = cart?.totalQuantity ?? 0;
  const customer = status === "authenticated" && user?.role === "CUSTOMER";
  const { data: orderCounts } = useOrderCounts("/orders", customer);
  const openOrders = customer && orderCounts ? (orderCounts.PENDING ?? 0) + (orderCounts.CONFIRMED ?? 0) + (orderCounts.SHIPPING ?? 0) : 0;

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
        <>
          <HeaderLink href="/cart" icon={ShoppingBag} label="Giỏ hàng" count={count} ariaLabel={`Giỏ hàng, ${count} sản phẩm`} />
          <HeaderLink
            href={customer ? "/account/orders" : "/login?next=%2Faccount%2Forders"}
            icon={Package}
            label="Đơn hàng"
            count={openOrders}
            ariaLabel={openOrders > 0 ? `Đơn hàng, ${openOrders} đơn đang xử lý` : "Đơn hàng"}
          />
        </>
      )}
    </div>
  );
}

function HeaderLink({ href, icon: Icon, label, count, ariaLabel }: { href: string; icon: LucideIcon; label: string; count: number; ariaLabel: string }) {
  return (
    <Link href={href} aria-label={ariaLabel} className="flex h-10 items-center gap-2 rounded-sm px-2 text-body-sm hover:bg-surface-muted">
      <span className="relative flex">
        <Icon aria-hidden className="size-5" />
        {count > 0 && (
          <span className="absolute -right-2 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold leading-none text-on-primary tabular-nums">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </span>
      <span className="hidden md:inline">{label}</span>
    </Link>
  );
}
