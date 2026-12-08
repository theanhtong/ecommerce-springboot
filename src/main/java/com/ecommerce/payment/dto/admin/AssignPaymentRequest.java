package com.ecommerce.payment.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AssignPaymentRequest(@NotBlank @Size(max = 20) String orderCode) {
}
