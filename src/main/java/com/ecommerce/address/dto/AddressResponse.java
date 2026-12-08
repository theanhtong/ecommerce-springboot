package com.ecommerce.address.dto;

import com.ecommerce.address.entity.Address;

import java.time.Instant;

public record AddressResponse(
        Long id,
        String recipientName,
        String recipientPhone,
        String province,
        String ward,
        String streetAddress,
        String fullAddress,
        boolean isDefault,
        Instant createdAt
) {

    public static AddressResponse from(Address a) {
        return new AddressResponse(a.getId(), a.getRecipientName(), a.getRecipientPhone(), a.getProvince(),
                a.getWard(), a.getStreetAddress(),
                String.join(", ", a.getStreetAddress(), a.getWard(), a.getProvince()),
                a.isDefault(), a.getCreatedAt());
    }
}
