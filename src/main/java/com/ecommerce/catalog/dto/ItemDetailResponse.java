package com.ecommerce.catalog.dto;

import com.ecommerce.catalog.entity.Gender;

import java.util.List;

public record ItemDetailResponse(
        Long id,
        String slug,
        String name,
        String description,
        Gender gender,
        CategoryResponse category,
        long minPrice,
        long maxPrice,
        boolean inStock,
        String thumbnailUrl,
        List<String> colors,
        List<String> sizes,
        List<PublicModelResponse> models
) {
}
