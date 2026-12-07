package com.ecommerce.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateCategoryRequest(
        @NotBlank(message = "Category name must not be blank")
        @Size(max = 100, message = "Category name must be at most 100 characters")
        String name
) {
}
