package com.ecommerce.order.dto;

public record CheckoutLineResponse(
        Long cartItemId,
        Long modelId,
        String itemName,
        String itemSlug,
        String color,
        String size,
        String imageUrl,
        Long unitPrice,
        int quantity,
        Long lineTotal,
        int availableQuantity,
        boolean purchasable,
        String problem
) {
}
