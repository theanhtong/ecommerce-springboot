package com.ecommerce.order.dto;

import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.entity.PaymentMethod;
import com.ecommerce.order.entity.PaymentStatus;

import java.time.Instant;

public record OrderSummaryResponse(
        String code,
        OrderStatus status,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        long total,
        int totalQuantity,
        String firstItemName,
        String firstImageUrl,
        Instant createdAt
) {
}
