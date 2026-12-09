package com.ecommerce.catalog.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ModelRequest(
        @NotBlank(message = "Color must not be blank")
        @Size(max = 50, message = "Color must be at most 50 characters")
        String color,

        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Color hex must look like #RRGGBB")
        String colorHex,

        @NotBlank(message = "Size must not be blank")
        @Size(max = 10, message = "Size must be at most 10 characters")
        String size,

        @NotNull(message = "Price is required")
        @PositiveOrZero(message = "Price must not be negative")
        Long price,

        @NotNull(message = "Quantity is required")
        @PositiveOrZero(message = "Quantity must not be negative")
        Integer quantity,

        @PositiveOrZero(message = "Sort order must not be negative")
        Integer sortOrder,

        @NotEmpty(message = "Model must have at least one image")
        @Size(max = 10, message = "Model can have at most 10 images")
        List<@NotBlank(message = "Image url must not be blank")
             @Size(max = 500, message = "Image url must be at most 500 characters") String> images
) {
}
