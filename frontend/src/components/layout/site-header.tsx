import Link from "next/link";
import Form from "next/form";
import { Search } from "lucide-react";
import { HeaderActions } from "./header-actions";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 md:gap-8 md:px-8">
        <Link href="/" className="shrink-0 text-h2 tracking-tight">
          Shop
        </Link>
        <Form action="/" className="relative flex min-w-0 flex-1 items-center md:max-w-md">
          <Search aria-hidden className="pointer-events-none absolute left-3 size-[18px] text-ink-muted" />
          <input
            name="q"
            type="search"
            placeholder="Tìm sản phẩm"
            aria-label="Tìm sản phẩm"
            className="h-10 w-full min-w-0 rounded-sm border border-line-strong bg-surface pl-10 pr-3 text-body-sm placeholder:text-ink-muted"
          />
        </Form>
        <div className="ml-auto">
          <HeaderActions />
        </div>
      </div>
    </header>
  );
}
