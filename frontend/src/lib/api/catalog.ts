import { cacheLife } from "next/cache";
import type { ApiEnvelope, Category, ItemDetail, ItemSummary, Page } from "./types";

const ORIGIN = process.env.API_ORIGIN ?? "http://localhost:8080";

export interface CatalogQuery {
  category?: string;
  gender?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort?: string;
  page: number;
}

export const PAGE_SIZE = 12;

async function getJson<T>(path: string): Promise<T | null> {
  const res = await fetch(`${ORIGIN}/api${path}`, { headers: { Accept: "application/json" } });
  if (res.status === 404) return null;
  const body = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !body?.success) {
    throw new Error(`GET ${path} failed with ${res.status}: ${body?.message ?? res.statusText}`);
  }
  return body.data ?? null;
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  return (await getJson<Category[]>("/categories")) ?? [];
}

export async function getItems(query: CatalogQuery): Promise<Page<ItemSummary>> {
  "use cache";
  cacheLife("minutes");
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...query, page: query.page - 1, pageSize: PAGE_SIZE })) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const page = await getJson<Page<ItemSummary>>(`/items?${params}`);
  return page ?? { content: [], page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 0, last: true };
}

export async function getItem(slug: string): Promise<ItemDetail | null> {
  "use cache";
  cacheLife("seconds");
  return getJson<ItemDetail>(`/items/${encodeURIComponent(slug)}`);
}
