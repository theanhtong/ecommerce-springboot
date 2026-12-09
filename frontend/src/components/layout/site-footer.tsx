import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 text-body-sm md:grid-cols-3 md:px-8">
        <div className="flex flex-col gap-2">
          <span className="text-h2">Shop</span>
          <p className="text-ink-muted">Quần áo basic, chất liệu tốt, giá dễ chịu.</p>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-label uppercase">Hỗ trợ</span>
          <span className="text-ink-muted">Đổi trả trong 7 ngày</span>
          <span className="text-ink-muted">Thanh toán COD hoặc chuyển khoản QR</span>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-label uppercase">Tài khoản</span>
          <Link href="/account/orders" className="text-ink-muted hover:text-ink">
            Đơn hàng của tôi
          </Link>
          <Link href="/cart" className="text-ink-muted hover:text-ink">
            Giỏ hàng
          </Link>
        </div>
      </div>
      <div className="border-t border-line py-4 text-center text-body-sm text-ink-muted">© 2026 Shop</div>
    </footer>
  );
}
