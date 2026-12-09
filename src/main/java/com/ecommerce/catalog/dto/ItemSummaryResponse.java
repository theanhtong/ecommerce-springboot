package com.ecommerce.catalog.dto;

import com.ecommerce.catalog.entity.Gender;

import java.util.List;
import java.util.Map;

public record ItemSummaryResponse(
        Long id,
        String slug,
        String name,
        Gender gender,
        CategoryResponse category,
        long minPrice,
        long maxPrice,
        boolean inStock,
        List<String> colors,
        Map<String, String> colorHexes,
        String thumbnailUrl
) {
}
