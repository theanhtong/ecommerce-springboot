package com.ecommerce.catalog.dto;

import java.util.List;

public record PublicModelResponse(
        Long id,
        String color,
        String colorHex,
        String size,
        long price,
        int availableQuantity,
        boolean inStock,
        List<String> images
) {
}
