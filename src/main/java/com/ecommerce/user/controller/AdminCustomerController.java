package com.ecommerce.user.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.user.dto.admin.CustomerDetailResponse;
import com.ecommerce.user.dto.admin.CustomerSummaryResponse;
import com.ecommerce.user.dto.admin.LockCustomerRequest;
import com.ecommerce.user.service.AdminCustomerService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/customers")
@RequiredArgsConstructor
public class AdminCustomerController {

    private final AdminCustomerService adminCustomerService;

    @GetMapping
    public ApiResponse<PageResponse<CustomerSummaryResponse>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Boolean locked,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(adminCustomerService.list(q, locked, page, size));
    }

    @GetMapping("/{customerId}")
    public ApiResponse<CustomerDetailResponse> get(@PathVariable Long customerId) {
        return ApiResponse.ok(adminCustomerService.get(customerId));
    }

    @PatchMapping("/{customerId}/lock")
    public ApiResponse<CustomerSummaryResponse> lock(@PathVariable Long customerId,
                                                     @Valid @RequestBody LockCustomerRequest request) {
        return ApiResponse.ok(adminCustomerService.setLocked(customerId, request.locked()),
                request.locked() ? "Customer locked" : "Customer unlocked");
    }
}
