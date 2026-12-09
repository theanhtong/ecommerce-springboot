"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import type { CatalogQuery } from "@/lib/api/catalog";
import { catalogHref, SORTS } from "@/lib/catalog-query";

export function SortSelect({ query }: { query: CatalogQuery }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <label className="relative flex shrink-0 items-center">
      <span className="sr-only">Sắp xếp</span>
      <select
        value={query.sort ?? "newest"}
        disabled={pending}
        onChange={(e) => {
          const sort = e.target.value === "newest" ? undefined : e.target.value;
          startTransition(() => router.push(catalogHref(query, { sort }), { scroll: false }));
        }}
        className="h-10 w-[200px] cursor-pointer appearance-none rounded-sm border border-line-strong bg-surface pl-3 pr-9 text-body-sm disabled:opacity-60"
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 size-4 text-ink-muted" />
    </label>
  );
}
