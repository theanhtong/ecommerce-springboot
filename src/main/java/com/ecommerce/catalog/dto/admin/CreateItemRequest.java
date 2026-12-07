package com.ecommerce.catalog.dto.admin;

import com.ecommerce.catalog.entity.Gender;
import com.ecommerce.catalog.entity.ItemStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateItemRequest(
        @NotNull(message = "Category is required")
        Long categoryId,

        @NotBlank(message = "Name must not be blank")
        @Size(max = 200, message = "Name must be at most 200 characters")
        String name,

        String description,

        Gender gender,

        ItemStatus status,

        @NotEmpty(message = "Item must have at least one model")
        List<@Valid ModelRequest> models
) {
}
