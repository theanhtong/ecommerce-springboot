package com.ecommerce.order.dto.admin;

import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.entity.PaymentMethod;
import com.ecommerce.order.entity.PaymentStatus;

import java.time.Instant;

public record AdminOrderSummaryResponse(
        String code,
        OrderStatus status,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        long total,
        int totalQuantity,
        String customerEmail,
        String recipientName,
        String recipientPhone,
        Instant createdAt,
        Instant updatedAt
) {
}
