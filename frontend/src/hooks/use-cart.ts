"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

export function useAddToCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { modelId: number; quantity: number }) =>
      api<Cart>("/cart/items", { method: "POST", body: input }),
    onSuccess: (cart) => {
      queryClient.setQueryData(cartKey, cart);
    },
  });
}
