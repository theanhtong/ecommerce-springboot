package com.ecommerce.user.dto.admin;

import com.ecommerce.order.dto.OrderSummaryResponse;

import java.util.List;

public record CustomerDetailResponse(
        CustomerSummaryResponse customer,
        long addressCount,
        List<OrderSummaryResponse> recentOrders
) {
}
