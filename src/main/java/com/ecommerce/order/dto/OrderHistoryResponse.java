package com.ecommerce.order.dto;

import com.ecommerce.order.entity.OrderStatus;

import java.time.Instant;

public record OrderHistoryResponse(
        OrderStatus fromStatus,
        OrderStatus toStatus,
        String changedBy,
        String note,
        Instant createdAt
) {
}
