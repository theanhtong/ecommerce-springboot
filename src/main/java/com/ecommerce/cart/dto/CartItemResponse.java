package com.ecommerce.cart.dto;

public record CartItemResponse(
        Long id,
        Long itemId,
        String itemSlug,
        String itemName,
        Long modelId,
        String color,
        String size,
        String imageUrl,
        Long unitPrice,
        int quantity,
        Long lineTotal,
        int availableQuantity,
        CartLineStatus status,
        boolean purchasable
) {
}
