package com.ecommerce.catalog.dto.admin;

import jakarta.validation.constraints.NotNull;

public record AdjustStockRequest(
        @NotNull(message = "Change is required")
        Integer change
) {
}
