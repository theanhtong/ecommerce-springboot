import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-6 px-4 py-24 md:px-8">
      <p className="text-label uppercase text-ink-muted">Đang xây dựng</p>
      <h1 className="text-display">Cửa hàng sắp ra mắt.</h1>
      <p className="max-w-xl text-ink-muted">
        Giao diện đang được dựng trên design system. Xem toàn bộ màu, chữ và component tại trang Design System.
      </p>
      <Link
        href="/design-system"
        className="inline-flex h-11 w-fit items-center rounded-sm bg-ink px-6 font-semibold text-on-ink"
      >
        Xem Design System
      </Link>
    </main>
  );
}
