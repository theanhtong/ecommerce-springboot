import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CatalogQuery } from "@/lib/api/catalog";
import { catalogHref } from "@/lib/catalog-query";
import { cn } from "@/lib/utils";

function pages(current: number, total: number): Array<number | "gap"> {
  const set = new Set([1, total, current - 1, current, current + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: Array<number | "gap"> = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pagination({ query, totalPages }: { query: CatalogQuery; totalPages: number }) {
  if (totalPages <= 1) return null;
  const current = Math.min(query.page, totalPages);
  const cell = "flex size-10 items-center justify-center rounded-sm text-body-sm tabular-nums";
  return (
    <nav aria-label="Phân trang" className="mt-12 flex items-center justify-center gap-1">
      {current > 1 ? (
        <Link href={catalogHref(query, { page: current - 1 })} aria-label="Trang trước" className={cn(cell, "hover:bg-surface-muted")}>
          <ChevronLeft aria-hidden className="size-4" />
        </Link>
      ) : (
        <span className={cn(cell, "text-line-strong")} aria-hidden>
          <ChevronLeft className="size-4" />
        </span>
      )}
      {pages(current, totalPages).map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} className={cn(cell, "text-ink-muted")}>
            …
          </span>
        ) : (
          <Link
            key={p}
            href={catalogHref(query, { page: p })}
            aria-current={p === current ? "page" : undefined}
            className={cn(cell, p === current ? "bg-primary font-semibold text-on-primary" : "hover:bg-surface-muted")}
          >
            {p}
          </Link>
        ),
      )}
      {current < totalPages ? (
        <Link href={catalogHref(query, { page: current + 1 })} aria-label="Trang sau" className={cn(cell, "hover:bg-surface-muted")}>
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      ) : (
        <span className={cn(cell, "text-line-strong")} aria-hidden>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
