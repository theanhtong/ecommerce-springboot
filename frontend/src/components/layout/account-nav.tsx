"use client";

import { LogOut, MapPin, Package, UserRound } from "lucide-react";
import { useLogout } from "@/components/auth/use-logout";
import { SideNav } from "./side-nav";

export function AccountNav() {
  const { logout, pending } = useLogout();
  return (
    <div className="flex flex-col gap-1">
      <SideNav
        items={[
          { href: "/account", label: "Hồ sơ", icon: UserRound, exact: true },
          { href: "/account/addresses", label: "Sổ địa chỉ", icon: MapPin },
          { href: "/account/orders", label: "Đơn hàng", icon: Package },
        ]}
      />
      <button
        type="button"
        onClick={logout}
        disabled={pending}
        className="hidden h-10 items-center gap-3 rounded-sm px-3 text-left text-body-sm text-ink-muted hover:bg-surface-muted hover:text-danger disabled:opacity-50 lg:flex"
      >
        <LogOut aria-hidden className="size-[18px]" />
        Đăng xuất
      </button>
    </div>
  );
}
