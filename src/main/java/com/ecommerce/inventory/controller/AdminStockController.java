package com.ecommerce.inventory.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.inventory.dto.StockMovementResponse;
import com.ecommerce.inventory.entity.StockMovementReason;
import com.ecommerce.inventory.service.StockHistoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Admin - Items")
@RequestMapping("/api/admin/items/{itemId}/stock-movements")
@RequiredArgsConstructor
public class AdminStockController {

    private final StockHistoryService stockHistoryService;

    @Operation(summary = "List stock movements of an item, newest first")
    @GetMapping
    public ApiResponse<PageResponse<StockMovementResponse>> history(
            @PathVariable Long itemId,
            @RequestParam(required = false) Long modelId,
            @RequestParam(required = false) StockMovementReason reason,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(stockHistoryService.history(itemId, modelId, reason, page, size));
    }
}
