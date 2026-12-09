import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-start justify-center gap-4 px-4 py-24 md:px-8">
      <p className="text-label uppercase text-ink-muted">404</p>
      <h1 className="text-display">Không tìm thấy trang.</h1>
      <p className="text-ink-muted">Trang bạn tìm không tồn tại hoặc sản phẩm đã ngừng bán.</p>
      <Link href="/" className="inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary">
        Về trang chủ
      </Link>
    </main>
  );
}
