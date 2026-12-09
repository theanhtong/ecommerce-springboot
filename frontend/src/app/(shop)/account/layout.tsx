import { AccountGreeting } from "@/components/auth/account-greeting";
import { RequireAuth } from "@/components/auth/require-auth";
import { AccountNav } from "@/components/layout/account-nav";

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-10 md:px-8 md:pt-14">
      <RequireAuth role="CUSTOMER">
        <AccountGreeting />
        <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
          <aside className="self-start rounded-md border border-line bg-surface p-2 shadow-card">
            <AccountNav />
          </aside>
          <div className="min-w-0">{children}</div>
        </div>
      </RequireAuth>
    </div>
  );
}
