package com.ecommerce.order.dto.admin;

import com.ecommerce.order.entity.PaymentStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdatePaymentStatusRequest(
        @NotNull(message = "Payment status is required")
        PaymentStatus status,

        @Size(max = 200, message = "Note must be at most 200 characters")
        String note
) {
}
