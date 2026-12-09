package com.ecommerce.catalog.dto.admin;

import com.ecommerce.catalog.entity.ItemStatus;

import java.util.List;

public record AdminModelResponse(
        Long id,
        String sku,
        String color,
        String colorHex,
        String size,
        Long price,
        Integer sortOrder,
        ItemStatus status,
        int quantity,
        List<String> images
) {
}
