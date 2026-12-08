package com.ecommerce.report.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.report.dto.LowStockResponse;
import com.ecommerce.report.dto.StatsOverviewResponse;
import com.ecommerce.report.dto.TopItemResponse;
import com.ecommerce.report.service.StatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@Tag(name = "Admin - Stats")
@RequestMapping("/api/admin/stats")
@RequiredArgsConstructor
public class AdminStatsController {

    private final StatsService statsService;

    @Operation(summary = "Orders, revenue and new customers for a date range")
    @GetMapping("/overview")
    public ApiResponse<StatsOverviewResponse> overview(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ApiResponse.ok(statsService.overview(from, to));
    }

    @Operation(summary = "Best selling items for a date range")
    @GetMapping("/top-items")
    public ApiResponse<List<TopItemResponse>> topItems(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "10") @Min(1) @Max(50) int limit) {
        return ApiResponse.ok(statsService.topItems(from, to, limit));
    }

    @Operation(summary = "Models at or below a stock threshold")
    @GetMapping("/low-stock")
    public ApiResponse<List<LowStockResponse>> lowStock(
            @RequestParam(defaultValue = "5") @Min(0) @Max(1000) int threshold,
            @RequestParam(defaultValue = "50") @Min(1) @Max(200) int limit) {
        return ApiResponse.ok(statsService.lowStock(threshold, limit));
    }
}
