package com.ecommerce.catalog.dto.admin;

import com.ecommerce.catalog.entity.Gender;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateItemRequest(
        @NotNull(message = "Category is required")
        Long categoryId,

        @NotBlank(message = "Name must not be blank")
        @Size(max = 200, message = "Name must be at most 200 characters")
        String name,

        String description,

        @NotNull(message = "Gender is required")
        Gender gender,

        @Size(max = 220, message = "Slug must be at most 220 characters")
        String slug
) {
}
