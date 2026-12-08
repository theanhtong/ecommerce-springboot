package com.ecommerce.inventory.dto;

import com.ecommerce.inventory.entity.StockMovementReason;

import java.time.Instant;

public record StockMovementResponse(
        Long id,
        Long modelId,
        String sku,
        String color,
        String size,
        int change,
        StockMovementReason reason,
        String orderCode,
        Instant createdAt
) {
}
