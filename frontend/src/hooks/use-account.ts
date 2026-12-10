"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Address, AddressInput, Order, OrderStatus, OrderSummary, Page, PaymentInfo } from "@/lib/api/types";

export const addressesKey = ["addresses"] as const;

export function useAddresses(enabled = true) {
  return useQuery({ queryKey: addressesKey, queryFn: () => api<Address[]>("/addresses"), enabled });
}

export function useSaveAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: AddressInput }) =>
      id ? api<Address>(`/addresses/${id}`, { method: "PUT", body: input }) : api<Address>("/addresses", { method: "POST", body: input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: addressesKey }),
  });
}

export function useSetDefaultAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<Address>(`/addresses/${id}/default`, { method: "PATCH" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: addressesKey }),
  });
}

export function useDeleteAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/addresses/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: addressesKey }),
  });
}

export function useMyOrders(status: OrderStatus | undefined, page: number) {
  return useQuery({
    queryKey: ["orders", status ?? "all", page],
    queryFn: () => api<Page<OrderSummary>>("/orders", { query: { status, page, size: 10 } }),
    placeholderData: (prev) => prev,
  });
}

export function useOrder(code: string, pollMs?: number | false) {
  return useQuery({
    queryKey: ["order", code],
    queryFn: () => api<Order>(`/orders/${code}`),
    refetchInterval: (query) => {
      const o = query.state.data;
      return pollMs && o && o.status === "PENDING" && o.paymentStatus !== "PAID" ? pollMs : false;
    },
  });
}

export function usePaymentInfo(code: string, poll: boolean) {
  return useQuery({
    queryKey: ["payment", code],
    queryFn: () => api<PaymentInfo>(`/orders/${code}/payment`),
    refetchInterval: poll ? 4000 : false,
  });
}

export function useCancelOrder(code: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) => api<Order>(`/orders/${code}/cancel`, { method: "POST", body: { reason: reason || undefined } }),
    onSuccess: (order) => {
      qc.setQueryData(["order", code], order);
      void qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

const ORDER_STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "SHIPPING", "DELIVERED", "CANCELLED", "RETURNED"];

export function useOrderCounts(path: "/orders" | "/admin/orders", enabled = true, filter: { from?: string; to?: string } = {}) {
  return useQuery({
    enabled,
    queryKey: [path === "/orders" ? "orders" : "admin", "order-counts", path, filter],
    queryFn: async () => {
      const totals = await Promise.all(
        [undefined, ...ORDER_STATUSES].map((status) => api<Page<unknown>>(path, { query: { ...filter, status, page: 0, size: 1 } }).then((p) => p.totalElements)),
      );
      const counts: Record<string, number> = { ALL: totals[0] };
      ORDER_STATUSES.forEach((s, i) => (counts[s] = totals[i + 1]));
      return counts;
    },
  });
}
