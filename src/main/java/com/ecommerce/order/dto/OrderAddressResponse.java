package com.ecommerce.order.dto;

public record OrderAddressResponse(
        String recipientName,
        String recipientPhone,
        String fullAddress
) {
}
