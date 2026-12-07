package com.ecommerce.catalog.dto.admin;

import com.ecommerce.catalog.dto.CategoryResponse;
import com.ecommerce.catalog.entity.Gender;
import com.ecommerce.catalog.entity.ItemStatus;

import java.time.Instant;
import java.util.List;

public record AdminItemResponse(
        Long id,
        String slug,
        String name,
        String description,
        Gender gender,
        ItemStatus status,
        CategoryResponse category,
        String thumbnailUrl,
        Instant createdAt,
        Instant updatedAt,
        List<AdminModelResponse> models
) {
}
