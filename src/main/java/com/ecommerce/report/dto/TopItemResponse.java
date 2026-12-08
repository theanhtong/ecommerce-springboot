package com.ecommerce.report.dto;

public record TopItemResponse(
        Long itemId,
        String itemName,
        long quantitySold,
        long revenue
) {
}
