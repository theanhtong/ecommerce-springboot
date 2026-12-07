package com.ecommerce.catalog.dto;

import com.ecommerce.catalog.entity.Gender;

import java.util.List;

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
        String thumbnailUrl
) {
}
