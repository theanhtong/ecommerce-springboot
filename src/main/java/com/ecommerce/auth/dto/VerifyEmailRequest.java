package com.ecommerce.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record VerifyEmailRequest(
        @NotBlank(message = "Token must not be blank")
        @Size(max = 200, message = "Token is not valid")
        String token
) {
}
