package com.ecommerce.order.dto.admin;

import com.ecommerce.order.dto.OrderResponse;

import java.util.List;

public record AdminOrderResponse(
        OrderResponse order,
        Long customerId,
        String customerEmail,
        String customerName,
        List<String> allowedNextStatuses
) {
}
