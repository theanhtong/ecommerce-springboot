package com.ecommerce.order.dto;

import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.entity.PaymentMethod;
import com.ecommerce.order.entity.PaymentStatus;

import java.time.Instant;
import java.util.List;

public record OrderResponse(
        String code,
        OrderStatus status,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        long subtotal,
        long shippingFee,
        long total,
        long paidAmount,
        String note,
        String cancelReason,
        boolean cancellable,
        OrderAddressResponse address,
        List<OrderItemResponse> items,
        List<OrderHistoryResponse> history,
        Instant paidAt,
        Instant createdAt,
        Instant updatedAt
) {
}
