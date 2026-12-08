package com.ecommerce.order.dto.admin;

import com.ecommerce.address.dto.AddressRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateOrderAddressRequest(
        @NotNull(message = "Address is required")
        @Valid
        AddressRequest address,

        @Size(max = 255, message = "Note must be at most 255 characters")
        String note
) {
}
