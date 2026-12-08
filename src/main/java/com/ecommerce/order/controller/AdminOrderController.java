package com.ecommerce.order.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.order.dto.admin.AdminOrderResponse;
import com.ecommerce.order.dto.admin.AdminOrderSummaryResponse;
import com.ecommerce.order.dto.admin.UpdateOrderAddressRequest;
import com.ecommerce.order.dto.admin.UpdateOrderItemsRequest;
import com.ecommerce.order.dto.admin.UpdateOrderStatusRequest;
import com.ecommerce.order.dto.admin.UpdatePaymentStatusRequest;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.entity.PaymentStatus;
import com.ecommerce.order.service.AdminOrderService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
public class AdminOrderController {

    private final AdminOrderService adminOrderService;

    @GetMapping
    public ApiResponse<PageResponse<AdminOrderSummaryResponse>> list(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) PaymentStatus paymentStatus,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(adminOrderService.list(status, paymentStatus, q, from, to, page, size));
    }

    @GetMapping("/{code}")
    public ApiResponse<AdminOrderResponse> get(@PathVariable String code) {
        return ApiResponse.ok(adminOrderService.get(code));
    }

    @PatchMapping("/{code}/status")
    public ApiResponse<AdminOrderResponse> updateStatus(@AuthenticationPrincipal Jwt jwt, @PathVariable String code,
                                                        @Valid @RequestBody UpdateOrderStatusRequest request) {
        return ApiResponse.ok(adminOrderService.updateStatus(code, request.status(), request.note(),
                Long.valueOf(jwt.getSubject())), "Order status updated");
    }

    @PatchMapping("/{code}/payment")
    public ApiResponse<AdminOrderResponse> updatePayment(@AuthenticationPrincipal Jwt jwt, @PathVariable String code,
                                                         @Valid @RequestBody UpdatePaymentStatusRequest request) {
        return ApiResponse.ok(adminOrderService.updatePaymentStatus(code, request.status(), request.note(),
                Long.valueOf(jwt.getSubject())), "Payment status updated");
    }

    @PutMapping("/{code}/address")
    public ApiResponse<AdminOrderResponse> updateAddress(@AuthenticationPrincipal Jwt jwt, @PathVariable String code,
                                                         @Valid @RequestBody UpdateOrderAddressRequest request) {
        return ApiResponse.ok(adminOrderService.updateAddress(code, request, Long.valueOf(jwt.getSubject())),
                "Order address updated");
    }

    @PatchMapping("/{code}/items")
    public ApiResponse<AdminOrderResponse> updateItems(@AuthenticationPrincipal Jwt jwt, @PathVariable String code,
                                                       @Valid @RequestBody UpdateOrderItemsRequest request) {
        return ApiResponse.ok(adminOrderService.updateItems(code, request, Long.valueOf(jwt.getSubject())),
                "Order items updated");
    }
}
