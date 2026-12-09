import type { CatalogQuery } from "@/lib/api/catalog";

type RawParams = Record<string, string | string[] | undefined>;

export const SORTS = [
  { value: "newest", label: "Mới nhất" },
  { value: "price_asc", label: "Giá thấp đến cao" },
  { value: "price_desc", label: "Giá cao đến thấp" },
] as const;

export const GENDERS = [
  { value: "men", label: "Nam" },
  { value: "women", label: "Nữ" },
  { value: "unisex", label: "Unisex" },
] as const;

export const PRICE_RANGES = [
  { key: "under-200", label: "Dưới 200.000₫", max: 199_999 },
  { key: "200-500", label: "200.000₫ – 500.000₫", min: 200_000, max: 500_000 },
  { key: "over-500", label: "Trên 500.000₫", min: 500_001 },
] as const;

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  const trimmed = v?.trim();
  return trimmed ? trimmed.slice(0, 100) : undefined;
}

function nonNegative(value: string | undefined): number | undefined {
  if (!value || !/^\d{1,9}$/.test(value)) return undefined;
  return Number(value);
}

export function parseCatalogQuery(raw: RawParams): CatalogQuery {
  const sort = first(raw.sort);
  const gender = first(raw.gender)?.toLowerCase();
  const page = Number(first(raw.page));
  return {
    category: first(raw.category),
    gender: GENDERS.some((g) => g.value === gender) ? gender : undefined,
    q: first(raw.q),
    minPrice: nonNegative(first(raw.minPrice)),
    maxPrice: nonNegative(first(raw.maxPrice)),
    inStock: first(raw.inStock) === "true" ? true : undefined,
    sort: SORTS.some((s) => s.value === sort) ? sort : undefined,
    page: Number.isInteger(page) && page > 0 && page < 10_000 ? page : 1,
  };
}

export function catalogHref(query: CatalogQuery, patch: Partial<CatalogQuery> = {}): string {
  const next: Partial<CatalogQuery> = { ...query, page: undefined, ...patch };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(next)) {
    if (value === undefined || value === "" || value === false) continue;
    if (key === "page" && value === 1) continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}

export function hasFilters(query: CatalogQuery): boolean {
  return Boolean(
    query.gender || query.minPrice !== undefined || query.maxPrice !== undefined || query.inStock,
  );
}
