"use client";

import { MapPin, Package, UserRound } from "lucide-react";
import { toast } from "@/components/ui";
import { SideNav } from "./side-nav";

export function AccountNav() {
  return (
    <div className="flex flex-col gap-2">
      <SideNav
        items={[
          { href: "/account", label: "Hồ sơ", icon: UserRound, exact: true },
          { href: "/account/addresses", label: "Sổ địa chỉ", icon: MapPin },
          { href: "/account/orders", label: "Đơn hàng", icon: Package },
        ]}
      />
      <button
        type="button"
        onClick={() => toast.info("Bản mẫu: chưa nối API")}
        className="hidden h-10 cursor-pointer items-center px-3 text-left text-body-sm text-ink-muted hover:text-ink lg:flex"
      >
        Đăng xuất
      </button>
    </div>
  );
}
