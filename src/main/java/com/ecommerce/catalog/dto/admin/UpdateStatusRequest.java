package com.ecommerce.catalog.dto.admin;

import com.ecommerce.catalog.entity.ItemStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateStatusRequest(
        @NotNull(message = "Status is required")
        ItemStatus status
) {
}
