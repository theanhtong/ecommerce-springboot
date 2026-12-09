"use client";

import Link from "next/link";
import { LogOut } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useLogout } from "./use-logout";

export function AdminUser() {
  const { user } = useAuth();
  const { logout, pending } = useLogout();
  return (
    <div className="flex flex-col gap-3 border-t border-line px-5 py-5">
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-body-sm font-semibold">{user?.fullName}</span>
        <span className="truncate text-body-sm text-ink-muted">{user?.email}</span>
      </div>
      <div className="flex items-center justify-between gap-3 text-body-sm">
        <Link href="/" className="text-ink-muted hover:text-ink">
          Xem cửa hàng
        </Link>
        <button type="button" onClick={logout} disabled={pending} className="flex items-center gap-1.5 text-ink-muted hover:text-danger disabled:opacity-50">
          <LogOut aria-hidden className="size-4" />
          Đăng xuất
        </button>
      </div>
    </div>
  );
}
