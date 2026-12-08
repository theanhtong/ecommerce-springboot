package com.ecommerce.catalog.controller;

import com.ecommerce.catalog.dto.admin.AdjustStockRequest;
import com.ecommerce.catalog.dto.admin.AdminItemResponse;
import com.ecommerce.catalog.dto.admin.AdminItemSummaryResponse;
import com.ecommerce.catalog.dto.admin.CreateItemRequest;
import com.ecommerce.catalog.dto.admin.ModelRequest;
import com.ecommerce.catalog.dto.admin.UpdateItemRequest;
import com.ecommerce.catalog.dto.admin.UpdateModelRequest;
import com.ecommerce.catalog.dto.admin.UpdateStatusRequest;
import com.ecommerce.catalog.entity.ItemStatus;
import com.ecommerce.catalog.service.AdminItemService;
import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.common.response.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Admin - Items")
@RequestMapping("/api/admin/items")
@RequiredArgsConstructor
public class AdminItemController {

    private final AdminItemService adminItemService;

    @Operation(summary = "Create an item with its models")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AdminItemResponse> create(@Valid @RequestBody CreateItemRequest request) {
        return ApiResponse.ok(adminItemService.create(request), "Item created successfully");
    }

    @Operation(summary = "List items with filters")
    @GetMapping
    public ApiResponse<PageResponse<AdminItemSummaryResponse>> list(
            @RequestParam(required = false) ItemStatus status,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(adminItemService.list(status, categoryId, q, page, size));
    }

    @Operation(summary = "Get an item with every model")
    @GetMapping("/{itemId}")
    public ApiResponse<AdminItemResponse> get(@PathVariable Long itemId) {
        return ApiResponse.ok(adminItemService.get(itemId));
    }

    @Operation(summary = "Update item details")
    @PutMapping("/{itemId}")
    public ApiResponse<AdminItemResponse> update(@PathVariable Long itemId,
                                                 @Valid @RequestBody UpdateItemRequest request) {
        return ApiResponse.ok(adminItemService.update(itemId, request), "Item updated successfully");
    }

    @Operation(summary = "Activate or deactivate an item")
    @PatchMapping("/{itemId}/status")
    public ApiResponse<AdminItemResponse> updateStatus(@PathVariable Long itemId,
                                                       @Valid @RequestBody UpdateStatusRequest request) {
        return ApiResponse.ok(adminItemService.updateStatus(itemId, request.status()), "Item status updated");
    }

    @Operation(summary = "Add a model to an item")
    @PostMapping("/{itemId}/models")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AdminItemResponse> addModel(@PathVariable Long itemId,
                                                   @Valid @RequestBody ModelRequest request) {
        return ApiResponse.ok(adminItemService.addModel(itemId, request), "Model added successfully");
    }

    @Operation(summary = "Update a model's price, status, sort order and images")
    @PutMapping("/{itemId}/models/{modelId}")
    public ApiResponse<AdminItemResponse> updateModel(@PathVariable Long itemId, @PathVariable Long modelId,
                                                      @Valid @RequestBody UpdateModelRequest request) {
        return ApiResponse.ok(adminItemService.updateModel(itemId, modelId, request), "Model updated successfully");
    }

    @Operation(summary = "Delete a model that has never been ordered")
    @DeleteMapping("/{itemId}/models/{modelId}")
    public ApiResponse<AdminItemResponse> deleteModel(@PathVariable Long itemId, @PathVariable Long modelId) {
        return ApiResponse.ok(adminItemService.deleteModel(itemId, modelId), "Model deleted successfully");
    }

    @Operation(summary = "Increase or decrease a model's stock")
    @PostMapping("/{itemId}/models/{modelId}/stock")
    public ApiResponse<AdminItemResponse> adjustStock(@PathVariable Long itemId, @PathVariable Long modelId,
                                                      @Valid @RequestBody AdjustStockRequest request) {
        return ApiResponse.ok(adminItemService.adjustStock(itemId, modelId, request.change()), "Stock adjusted");
    }
}
