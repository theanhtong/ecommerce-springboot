package com.ecommerce.report.dto;

public record LowStockResponse(
        Long itemId,
        String itemName,
        Long modelId,
        String sku,
        String color,
        String size,
        int quantity
) {
}
