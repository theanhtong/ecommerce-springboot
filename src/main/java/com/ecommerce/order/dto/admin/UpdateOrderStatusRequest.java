package com.ecommerce.order.dto.admin;

import com.ecommerce.order.entity.OrderStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateOrderStatusRequest(
        @NotNull(message = "Status is required")
        OrderStatus status,

        @Size(max = 255, message = "Note must be at most 255 characters")
        String note
) {
}
