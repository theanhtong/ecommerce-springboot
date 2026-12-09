import { AccountNav } from "@/components/template/account-nav";
import { TemplateNotice } from "@/components/ui";
import { MOCK_USER } from "@/lib/mock";

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <>
      <TemplateNotice />
      <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-10 md:px-8 md:pt-14">
        <div className="mb-8 flex flex-col gap-1">
          <p className="text-label uppercase text-ink-muted">Tài khoản</p>
          <h1 className="text-h1">Xin chào, {MOCK_USER.fullName}</h1>
        </div>
        <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
          <aside className="self-start rounded-md border border-line bg-surface shadow-card p-2">
            <AccountNav />
          </aside>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </>
  );
}
