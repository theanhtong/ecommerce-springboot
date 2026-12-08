package com.ecommerce.order.dto;

public record OrderItemResponse(
        Long id,
        Long modelId,
        String itemName,
        String sku,
        String color,
        String size,
        String imageUrl,
        Long unitPrice,
        int quantity,
        Long lineTotal
) {
}
