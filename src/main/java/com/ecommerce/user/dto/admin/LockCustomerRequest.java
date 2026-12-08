package com.ecommerce.user.dto.admin;

import jakarta.validation.constraints.NotNull;

public record LockCustomerRequest(
        @NotNull(message = "Locked flag is required")
        Boolean locked
) {
}
