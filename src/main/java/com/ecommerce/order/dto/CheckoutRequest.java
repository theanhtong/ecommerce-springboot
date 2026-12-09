package com.ecommerce.order.dto;

import com.ecommerce.order.entity.PaymentMethod;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CheckoutRequest(
        @Size(max = 50, message = "At most 50 cart items can be checked out at once")
        List<Long> cartItemIds,

        Long modelId,

        @Min(value = 1, message = "Quantity must be at least 1")
        @Max(value = 999, message = "Quantity must be at most 999")
        Integer quantity,

        Long addressId,

        PaymentMethod paymentMethod,

        @Size(max = 500, message = "Note must be at most 500 characters")
        String note,

        @Min(value = 0, message = "Expected total must not be negative")
        Long expectedTotal
) {
}
