import type { Metadata } from "next";
import Link from "next/link";
import { AdminUser } from "@/components/auth/admin-user";
import { RequireAuth } from "@/components/auth/require-auth";
import { AdminNav } from "@/components/layout/admin-nav";

export const metadata: Metadata = {
  title: { default: "Quản trị", template: "%s | Quản trị" },
  robots: { index: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-canvas">
      <RequireAuth role="ADMIN">
        <div className="flex flex-1 flex-col lg:flex-row">
          <aside className="border-b border-line bg-surface lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:flex lg:flex-col lg:border-b-0 lg:border-r">
            <div className="flex h-16 items-center justify-between gap-4 px-4 lg:px-5">
              <Link href="/admin" className="text-h2 tracking-tight">
                Shop{" "}
                <span className="text-body-sm font-normal text-ink-muted">
                  Admin
                </span>
              </Link>
              <Link
                href="/"
                className="text-body-sm text-ink-muted hover:text-ink lg:hidden"
              >
                Xem cửa hàng
              </Link>
            </div>
            <div className="px-3 pb-3 lg:pb-0">
              <AdminNav />
            </div>
            <div className="mt-auto hidden lg:block">
              <AdminUser />
            </div>
          </aside>
          <main className="min-w-0 flex-1 px-4 py-8 md:px-8 md:py-10">
            {children}
          </main>
        </div>
      </RequireAuth>
    </div>
  );
}
