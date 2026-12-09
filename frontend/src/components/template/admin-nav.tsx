"use client";

import { CreditCard, FolderTree, LayoutDashboard, Package, ShoppingBag, Users } from "lucide-react";
import { SideNav } from "./side-nav";

export function AdminNav() {
  return (
    <SideNav
      items={[
        { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, exact: true },
        { href: "/admin/orders", label: "Đơn hàng", icon: ShoppingBag },
        { href: "/admin/items", label: "Sản phẩm", icon: Package },
        { href: "/admin/categories", label: "Danh mục", icon: FolderTree },
        { href: "/admin/payments", label: "Giao dịch", icon: CreditCard },
        { href: "/admin/customers", label: "Khách hàng", icon: Users },
      ]}
    />
  );
}
