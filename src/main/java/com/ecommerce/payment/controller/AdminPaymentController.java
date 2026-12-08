package com.ecommerce.payment.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.payment.dto.admin.AdminPaymentResponse;
import com.ecommerce.payment.dto.admin.AssignPaymentRequest;
import com.ecommerce.payment.entity.PaymentResult;
import com.ecommerce.payment.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Admin - Payments")
@RequestMapping("/api/admin/payments")
@RequiredArgsConstructor
public class AdminPaymentController {

    private final PaymentService paymentService;

    @Operation(summary = "List received bank transfers, filter by result or search content, reference or order code")
    @GetMapping
    public ApiResponse<PageResponse<AdminPaymentResponse>> list(
            @RequestParam(required = false) PaymentResult result,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(paymentService.list(result, q, page, size));
    }

    @Operation(summary = "Assign an unmatched bank transfer to an order")
    @PostMapping("/{paymentId}/assign")
    public ApiResponse<AdminPaymentResponse> assign(@AuthenticationPrincipal Jwt jwt, @PathVariable Long paymentId,
                                                    @Valid @RequestBody AssignPaymentRequest request) {
        return ApiResponse.ok(paymentService.assign(paymentId, request.orderCode(), Long.valueOf(jwt.getSubject())),
                "Payment assigned");
    }
}
