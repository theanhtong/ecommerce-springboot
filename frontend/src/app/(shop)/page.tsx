import { Suspense } from "react";
import Link from "next/link";
import { SlidersHorizontal, X, SearchX } from "lucide-react";
import { FilterSidebar } from "@/components/catalog/filter-sidebar";
import { Pagination } from "@/components/catalog/pagination";
import { SortSelect } from "@/components/catalog/sort-select";
import { ProductCard } from "@/components/ui";
import { getCategories, getItems, type CatalogQuery } from "@/lib/api/catalog";
import { catalogHref, GENDERS, hasFilters, parseCatalogQuery, PRICE_RANGES } from "@/lib/catalog-query";
import { colorHex } from "@/lib/colors";
import { cn, formatVnd } from "@/lib/utils";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 md:px-8">
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Catalog({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const query = parseCatalogQuery(await searchParams);
  const [categories, result] = await Promise.all([getCategories(), getItems(query)]);
  const activeCategory = categories.find((c) => c.slug === query.category);
  const title = query.q ? `Kết quả cho “${query.q}”` : (activeCategory?.name ?? "Tất cả sản phẩm");

  return (
    <>
      <div className="flex flex-col gap-1 pb-6 pt-10 md:pt-14">
        <h1 className="truncate text-h1 md:text-display">{title}</h1>
        <p className="text-body-sm text-ink-muted tabular-nums">{result.totalElements} sản phẩm</p>
      </div>

      <nav aria-label="Danh mục" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden">
        <div className="flex gap-2 border-b border-line pb-4">
          {[{ slug: undefined, name: "Tất cả" }, ...categories].map((c) => {
            const active = query.category === c.slug;
            return (
              <Link
                key={c.slug ?? "all"}
                href={catalogHref(query, { category: c.slug })}
                aria-current={active || undefined}
                className={cn(
                  "flex h-9 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-body-sm",
                  active ? "border-primary bg-primary font-semibold text-on-primary" : "border-line-strong hover:border-ink",
                )}
              >
                {c.name}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="grid gap-8 pt-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
        <aside className="hidden self-start rounded-md border border-line bg-surface p-5 shadow-card lg:block">
          <FilterSidebar query={query} />
        </aside>

        <section aria-label="Sản phẩm" className="min-w-0">
          <div className="mb-6 flex items-center justify-between gap-3">
            <details className="group lg:hidden">
              <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-sm border border-line-strong px-3 text-body-sm font-semibold">
                <SlidersHorizontal aria-hidden className="size-4" />
                Bộ lọc
              </summary>
              <div className="absolute inset-x-4 z-20 mt-2 max-h-[70vh] overflow-y-auto rounded-md border border-line bg-surface p-5 shadow-card">
                <FilterSidebar query={query} />
              </div>
            </details>
            <ActiveFilters query={query} />
            <div className="ml-auto">
              <SortSelect query={query} />
            </div>
          </div>

          {result.content.length === 0 ? (
            <EmptyState query={query} />
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6">
              {result.content.map((item) => (
                <ProductCard
                  key={item.id}
                  name={item.name}
                  price={item.minPrice}
                  image={item.thumbnailUrl ?? undefined}
                  colors={item.colors.map((c) => colorHex(c, item.colorHexes?.[c]))}
                  soldOut={!item.inStock}
                  href={`/products/${item.slug}`}
                />
              ))}
            </div>
          )}

          <Pagination query={query} totalPages={result.totalPages} />
        </section>
      </div>
    </>
  );
}

function ActiveFilters({ query }: { query: CatalogQuery }) {
  if (!hasFilters(query)) return null;
  const chips: Array<{ label: string; href: string }> = [];
  const gender = GENDERS.find((g) => g.value === query.gender);
  if (gender) chips.push({ label: gender.label, href: catalogHref(query, { gender: undefined }) });
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const preset = PRICE_RANGES.find(
      (r) => ("min" in r ? r.min : undefined) === query.minPrice && ("max" in r ? r.max : undefined) === query.maxPrice,
    );
    const label =
      preset?.label ??
      [query.minPrice !== undefined && `từ ${formatVnd(query.minPrice)}`, query.maxPrice !== undefined && `đến ${formatVnd(query.maxPrice)}`]
        .filter(Boolean)
        .join(" ");
    chips.push({ label, href: catalogHref(query, { minPrice: undefined, maxPrice: undefined }) });
  }
  if (query.inStock) chips.push({ label: "Còn hàng", href: catalogHref(query, { inStock: undefined }) });

  return (
    <div className="hidden min-w-0 items-center gap-2 overflow-hidden md:flex">
      {chips.map((chip) => (
        <Link
          key={chip.label}
          href={chip.href}
          scroll={false}
          className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-surface-muted pl-3 pr-2 text-body-sm hover:bg-line"
        >
          {chip.label}
          <X aria-label="Bỏ lọc" className="size-3.5" />
        </Link>
      ))}
      <Link
        href={catalogHref({ page: 1, category: query.category, q: query.q, sort: query.sort })}
        scroll={false}
        className="shrink-0 whitespace-nowrap text-body-sm underline underline-offset-4"
      >
        Xoá bộ lọc
      </Link>
    </div>
  );
}

function EmptyState({ query }: { query: CatalogQuery }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-md border border-line bg-surface px-6 py-16 text-center shadow-card">
      <span className="mb-1 flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
        <SearchX aria-hidden className="size-6" />
      </span>
      <p className="text-h2">Không có sản phẩm phù hợp.</p>
      <p className="text-ink-muted">
        {hasFilters(query) || query.q ? "Thử bỏ bớt bộ lọc hoặc tìm với từ khoá khác." : "Danh mục này chưa có sản phẩm."}
      </p>
      <Link
        href={hasFilters(query) || query.q ? catalogHref({ page: 1, category: query.category }) : "/"}
        className="mt-2 inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover"
      >
        {hasFilters(query) || query.q ? "Xoá bộ lọc" : "Xem tất cả sản phẩm"}
      </Link>
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div aria-busy className="animate-pulse">
      <div className="flex flex-col gap-3 pb-6 pt-10 md:pt-14">
        <div className="h-10 w-72 rounded-sm bg-surface-muted" />
        <div className="h-4 w-24 rounded-sm bg-surface-muted" />
      </div>
      <div className="flex gap-2 border-b border-line pb-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-9 w-24 rounded-full bg-surface-muted" />
        ))}
      </div>
      <div className="grid gap-8 pt-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
        <div className="hidden flex-col gap-4 lg:flex">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-6 rounded-sm bg-surface-muted" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex flex-col gap-3">
              <div className="aspect-[3/4] bg-surface-muted" />
              <div className="h-4 w-3/4 rounded-sm bg-surface-muted" />
              <div className="h-4 w-1/3 rounded-sm bg-surface-muted" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
