package com.ecommerce.catalog.controller;

import com.ecommerce.catalog.dto.ItemDetailResponse;
import com.ecommerce.catalog.dto.ItemSearchCriteria;
import com.ecommerce.catalog.dto.ItemSort;
import com.ecommerce.catalog.dto.ItemSummaryResponse;
import com.ecommerce.catalog.entity.Gender;
import com.ecommerce.catalog.service.ItemQueryService;
import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.common.response.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Locale;

@RestController
@Tag(name = "Items")
@RequestMapping("/api/items")
@RequiredArgsConstructor
public class ItemController {

    private final ItemQueryService itemQueryService;

    @Operation(summary = "Search active items with filters, sorting and paging")
    @GetMapping
    public ApiResponse<PageResponse<ItemSummaryResponse>> search(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String gender,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String color,
            @RequestParam(required = false) String size,
            @RequestParam(required = false) @PositiveOrZero Long minPrice,
            @RequestParam(required = false) @PositiveOrZero Long maxPrice,
            @RequestParam(required = false) Boolean inStock,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int pageSize) {
        if (minPrice != null && maxPrice != null && minPrice > maxPrice) {
            throw new BadRequestException("minPrice must not be greater than maxPrice");
        }
        ItemSearchCriteria criteria = new ItemSearchCriteria(categoryId, category, parseGender(gender), q, color,
                size, minPrice, maxPrice, inStock, ItemSort.from(sort));
        return ApiResponse.ok(itemQueryService.search(criteria, page, pageSize));
    }

    @Operation(summary = "Get an active item with its models, prices, stock and images")
    @GetMapping("/{slug}")
    public ApiResponse<ItemDetailResponse> getBySlug(@PathVariable String slug) {
        return ApiResponse.ok(itemQueryService.getBySlug(slug));
    }

    private static Gender parseGender(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Gender.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid gender '" + value + "', allowed: men, women, unisex");
        }
    }
}
