import Link from "next/link";
import { ShoppingBag } from "lucide-react";

export function CartGuest() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-10 md:px-8 md:pt-14">
      <h1 className="mb-8 text-h1 md:text-display">Giỏ hàng</h1>
      <div className="flex flex-col items-center gap-3 rounded-md border border-line bg-surface px-6 py-16 text-center shadow-card">
        <span className="mb-1 flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
          <ShoppingBag aria-hidden className="size-6" />
        </span>
        <p className="text-h2">Đăng nhập để xem giỏ hàng</p>
        <p className="max-w-sm text-ink-muted">Giỏ hàng được lưu theo tài khoản, nên bạn mua tiếp được trên mọi thiết bị.</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/login?next=%2Fcart"
            className="inline-flex h-11 items-center justify-center rounded-sm bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover"
          >
            Đăng nhập
          </Link>
          <Link href="/register" className="inline-flex h-11 items-center justify-center rounded-sm border border-line-strong px-6 font-semibold hover:border-ink">
            Tạo tài khoản
          </Link>
        </div>
      </div>
    </div>
  );
}
