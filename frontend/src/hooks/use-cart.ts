"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Cart } from "@/lib/api/types";
import { useAuth } from "@/providers/auth-provider";

export const cartKey = ["cart"] as const;

export function useCart() {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: cartKey,
    queryFn: () => api<Cart>("/cart"),
    enabled: status === "authenticated" && user?.role === "CUSTOMER",
  });
}

function recompute(cart: Cart, items: Cart["items"]): Cart {
  return {
    ...cart,
    items,
    lineCount: items.length,
    totalQuantity: items.reduce((s, l) => s + l.quantity, 0),
    purchasableSubtotal: items.reduce((s, l) => s + (l.purchasable ? (l.lineTotal ?? 0) : 0), 0),
  };
}

export function withQuantity(cart: Cart, id: number, quantity: number): Cart {
  return recompute(
    cart,
    cart.items.map((l) => (l.id === id ? { ...l, quantity, lineTotal: l.unitPrice === null ? null : l.unitPrice * quantity } : l)),
  );
}

export function withoutLines(cart: Cart, ids: number[]): Cart {
  return recompute(
    cart,
    cart.items.filter((l) => !ids.includes(l.id)),
  );
}

export function patchCart(queryClient: QueryClient, patch: (cart: Cart) => Cart) {
  void queryClient.cancelQueries({ queryKey: cartKey });
  queryClient.setQueryData<Cart>(cartKey, (cart) => (cart ? patch(cart) : cart));
}

function useCartMutation<TInput>(request: (input: TInput) => Promise<Cart>, optimistic?: (cart: Cart, input: TInput) => Cart) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: request,
    onMutate: (input) => {
      if (optimistic) patchCart(queryClient, (cart) => optimistic(cart, input));
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(cartKey, cart);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: cartKey });
    },
  });
}

export function useAddToCart() {
  return useCartMutation((input: { modelId: number; quantity: number }) => api<Cart>("/cart/items", { method: "POST", body: input }));
}

export function useUpdateCartItem() {
  return useCartMutation(
    ({ id, quantity }: { id: number; quantity: number }) => api<Cart>(`/cart/items/${id}`, { method: "PATCH", body: { quantity } }),
    (cart, { id, quantity }) => withQuantity(cart, id, quantity),
  );
}

export function useRemoveCartItems() {
  return useCartMutation(
    (ids: number[]) =>
      ids.length === 1
        ? api<Cart>(`/cart/items/${ids[0]}`, { method: "DELETE" })
        : api<Cart>("/cart/items", { method: "DELETE", query: { ids: ids.join(",") } }),
    (cart, ids) => withoutLines(cart, ids),
  );
}

export function useClearCart() {
  return useCartMutation(
    () => api<Cart>("/cart", { method: "DELETE" }),
    (cart) => withoutLines(cart, cart.items.map((l) => l.id)),
  );
}
