import Link from "next/link";
import { Check } from "lucide-react";
import type { CatalogQuery } from "@/lib/api/catalog";
import { catalogHref, GENDERS, PRICE_RANGES } from "@/lib/catalog-query";
import { cn } from "@/lib/utils";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-line pb-6 last:border-b-0">
      <span className="text-label uppercase">{title}</span>
      {children}
    </div>
  );
}

function Option({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active || undefined}
      className={cn(
        "flex h-8 items-center gap-2 whitespace-nowrap text-body-sm",
        active ? "font-semibold text-ink" : "text-ink-muted hover:text-ink",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-sm border",
          active ? "border-primary bg-primary text-on-primary" : "border-line-strong",
        )}
      >
        {active && <Check className="size-3" strokeWidth={3} />}
      </span>
      {children}
    </Link>
  );
}

export function FilterSidebar({ query }: { query: CatalogQuery }) {
  return (
    <div className="flex flex-col gap-6">
      <Group title="Giới tính">
        {GENDERS.map((g) => (
          <Option
            key={g.value}
            active={query.gender === g.value}
            href={catalogHref(query, { gender: query.gender === g.value ? undefined : g.value })}
          >
            {g.label}
          </Option>
        ))}
      </Group>

      <Group title="Giá">
        {PRICE_RANGES.map((r) => {
          const min = "min" in r ? r.min : undefined;
          const max = "max" in r ? r.max : undefined;
          const active = query.minPrice === min && query.maxPrice === max;
          return (
            <Option
              key={r.key}
              active={active}
              href={catalogHref(query, active ? { minPrice: undefined, maxPrice: undefined } : { minPrice: min, maxPrice: max })}
            >
              {r.label}
            </Option>
          );
        })}
      </Group>

      <Group title="Tình trạng">
        <Option active={Boolean(query.inStock)} href={catalogHref(query, { inStock: query.inStock ? undefined : true })}>
          Chỉ hiện còn hàng
        </Option>
      </Group>
    </div>
  );
}
