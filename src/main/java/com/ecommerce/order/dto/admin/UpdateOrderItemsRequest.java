package com.ecommerce.order.dto.admin;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record UpdateOrderItemsRequest(
        @NotEmpty(message = "At least one item change is required")
        @Size(max = 50, message = "At most 50 item changes are allowed")
        List<@Valid @NotNull(message = "Item change must not be null") ItemChange> items,

        @Size(max = 255, message = "Note must be at most 255 characters")
        String note
) {

    public record ItemChange(
            @NotNull(message = "Order item id is required")
            Long orderItemId,

            @NotNull(message = "Quantity is required")
            @Min(value = 0, message = "Quantity must be at least 0")
            @Max(value = 999, message = "Quantity must be at most 999")
            Integer quantity
    ) {
    }
}
