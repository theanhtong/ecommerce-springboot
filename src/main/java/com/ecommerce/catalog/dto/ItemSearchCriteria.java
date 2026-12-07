package com.ecommerce.catalog.dto;

import com.ecommerce.catalog.entity.Gender;

public record ItemSearchCriteria(
        Long categoryId,
        String categorySlug,
        Gender gender,
        String keyword,
        String color,
        String size,
        Long minPrice,
        Long maxPrice,
        Boolean inStock,
        ItemSort sort
) {
}
