package com.ecommerce.catalog.dto.admin;

import com.ecommerce.catalog.entity.ItemStatus;

import java.time.Instant;

public record AdminItemSummaryResponse(
        Long id,
        String slug,
        String name,
        ItemStatus status,
        String categoryName,
        int modelCount,
        int activeModelCount,
        int totalStock,
        Long minPrice,
        Long maxPrice,
        String thumbnailUrl,
        Instant updatedAt
) {
}
