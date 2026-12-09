"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, X } from "lucide-react";
import { cn } from "@/lib/utils";

const GROUPS: Array<{ title: string; links: Array<[string, string]> }> = [
  {
    title: "Cửa hàng",
    links: [
      ["/", "Trang chủ"],
      ["/products/ao-thun-basic", "Chi tiết sản phẩm"],
      ["/khong-ton-tai", "Trang 404"],
      ["/design-system", "Design system"],
    ],
  },
  {
    title: "Đăng nhập",
    links: [
      ["/login", "Đăng nhập"],
      ["/register", "Đăng ký"],
      ["/forgot-password", "Quên mật khẩu"],
      ["/reset-password", "Đặt lại mật khẩu"],
      ["/verify-email", "Xác thực email"],
    ],
  },
  {
    title: "Mua hàng",
    links: [
      ["/cart", "Giỏ hàng"],
      ["/checkout", "Thanh toán"],
      ["/orders/DH261209QRPAY1/payment", "Quét QR"],
      ["/orders/DH261209QRPAY1", "Kết quả đặt hàng"],
    ],
  },
  {
    title: "Tài khoản",
    links: [
      ["/account", "Hồ sơ"],
      ["/account/addresses", "Sổ địa chỉ"],
      ["/account/orders", "Đơn hàng"],
      ["/account/orders/DH261208SBPRUX", "Chi tiết đơn"],
    ],
  },
  {
    title: "Admin",
    links: [
      ["/admin", "Tổng quan"],
      ["/admin/orders", "Đơn hàng"],
      ["/admin/orders/DH261205KXT8MA", "Chi tiết đơn"],
      ["/admin/items", "Sản phẩm"],
      ["/admin/items/new", "Thêm sản phẩm"],
      ["/admin/items/22", "Sửa sản phẩm"],
      ["/admin/categories", "Danh mục"],
      ["/admin/payments", "Giao dịch"],
      ["/admin/customers", "Khách hàng"],
      ["/admin/customers/7", "Chi tiết khách"],
    ],
  },
];

function Panel({ pathname, onNavigate }: { pathname: string | null; onNavigate: () => void }) {
  return (
    <div className="grid max-h-[70vh] gap-5 overflow-y-auto p-4 sm:grid-cols-2">
      {GROUPS.map((g) => (
        <div key={g.title} className="flex flex-col gap-1">
          <p className="px-2 pb-1 text-label uppercase text-ink-muted">{g.title}</p>
          {g.links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={pathname === href ? "page" : undefined}
              className={cn(
                "rounded-sm px-2 py-1.5 text-body-sm",
                pathname === href ? "bg-primary-soft font-semibold text-primary" : "hover:bg-surface-muted",
              )}
            >
              {label}
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
}

function CurrentPanel({ onNavigate }: { onNavigate: () => void }) {
  return <Panel pathname={usePathname()} onNavigate={onNavigate} />;
}

export function PageSwitcher() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <div className="w-[calc(100vw-2rem)] max-w-md rounded-md border border-line bg-surface shadow-pop">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="font-semibold">Chuyển trang mẫu</span>
            <button
              type="button"
              aria-label="Đóng"
              onClick={() => setOpen(false)}
              className="flex size-8 items-center justify-center rounded-sm text-ink-muted hover:bg-surface-muted hover:text-ink"
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
          <Suspense fallback={<Panel pathname={null} onNavigate={() => setOpen(false)} />}>
            <CurrentPanel onNavigate={() => setOpen(false)} />
          </Suspense>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 items-center gap-2 rounded-full bg-primary px-4 font-semibold text-on-primary shadow-pop hover:bg-primary-hover"
      >
        <LayoutGrid aria-hidden className="size-[18px]" />
        Trang mẫu
      </button>
    </div>
  );
}
