package com.ecommerce.address.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AddressRequest(
        @NotBlank(message = "Recipient name is required")
        @Size(max = 100, message = "Recipient name must be at most 100 characters")
        String recipientName,

        @NotBlank(message = "Recipient phone is required")
        @Pattern(regexp = "^\\s*(0|\\+84)[35789]\\d{8}\\s*$", message = "Recipient phone must be a valid Vietnamese mobile number")
        String recipientPhone,

        @NotBlank(message = "Province is required")
        @Size(max = 100, message = "Province must be at most 100 characters")
        String province,

        @NotBlank(message = "Ward is required")
        @Size(max = 100, message = "Ward must be at most 100 characters")
        String ward,

        @NotBlank(message = "Street address is required")
        @Size(max = 255, message = "Street address must be at most 255 characters")
        String streetAddress,

        Boolean isDefault
) {
}
