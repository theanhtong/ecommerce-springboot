"use client";

import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { api, type ApiOptions } from "@/lib/api/client";
import type {
  AdminItem,
  AdminItemSummary,
  AdminOrder,
  AdminOrderSummary,
  AdminPayment,
  Category,
  CustomerDetail,
  CustomerSummary,
  ItemStatus,
  LowStock,
  OrderStatus,
  Page,
  PaymentResult,
  PaymentStatus,
  StatsOverview,
  StockMovement,
  TopItem,
} from "@/lib/api/types";

type Query = ApiOptions["query"];

function usePaged<T>(key: string, path: string, query: Query) {
  return useQuery({
    queryKey: ["admin", key, query],
    queryFn: () => api<Page<T>>(path, { query }),
    placeholderData: (prev) => prev,
  });
}

export function useStats(from: string, to: string) {
  const overview = useQuery({ queryKey: ["admin", "stats", from, to], queryFn: () => api<StatsOverview>("/admin/stats/overview", { query: { from, to } }) });
  const top = useQuery({ queryKey: ["admin", "top", from, to], queryFn: () => api<TopItem[]>("/admin/stats/top-items", { query: { from, to, limit: 5 } }) });
  const low = useQuery({ queryKey: ["admin", "low-stock"], queryFn: () => api<LowStock[]>("/admin/stats/low-stock", { query: { threshold: 5, limit: 8 } }) });
  return { overview, top, low };
}

export function useAdminOrders(query: { status?: OrderStatus; paymentStatus?: PaymentStatus; q?: string; page?: number; size?: number }) {
  return usePaged<AdminOrderSummary>("orders", "/admin/orders", query);
}

export function useAdminOrder(code: string) {
  return useQuery({ queryKey: ["admin", "order", code], queryFn: () => api<AdminOrder>(`/admin/orders/${code}`) });
}

export function useAdminPayments(query: { result?: PaymentResult; q?: string; page?: number }) {
  return usePaged<AdminPayment>("payments", "/admin/payments", query);
}

export function useAdminCustomers(query: { q?: string; locked?: boolean; page?: number }) {
  return usePaged<CustomerSummary>("customers", "/admin/customers", query);
}

export function useAdminCustomer(id: number) {
  return useQuery({ queryKey: ["admin", "customer", id], queryFn: () => api<CustomerDetail>(`/admin/customers/${id}`) });
}

export function useAdminItems(query: { status?: ItemStatus; categoryId?: number; q?: string; page?: number }) {
  return usePaged<AdminItemSummary>("items", "/admin/items", query);
}

export function useAdminItem(id: number | null) {
  return useQuery({ queryKey: ["admin", "item", id], queryFn: () => api<AdminItem>(`/admin/items/${id}`), enabled: id !== null });
}

export function useStockMovements(itemId: number, page: number) {
  return useQuery({
    queryKey: ["admin", "stock", itemId, page],
    queryFn: () => api<Page<StockMovement>>(`/admin/items/${itemId}/stock-movements`, { query: { page, size: 10 } }),
    placeholderData: (prev) => prev,
  });
}

export function useCategories() {
  return useQuery({ queryKey: ["categories"], queryFn: () => api<Category[]>("/categories") });
}

export function useAdminMutation<TVars, TData>(
  request: (vars: TVars) => Promise<TData>,
  { set, invalidate = [] }: { set?: (data: TData) => [QueryKey, unknown] | null; invalidate?: QueryKey[] } = {},
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: (data) => {
      const entry = set?.(data);
      if (entry) qc.setQueryData(entry[0], entry[1]);
      for (const key of invalidate) void qc.invalidateQueries({ queryKey: key });
    },
  });
}
