package com.ecommerce.payment.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.payment.dto.PaymentInfoResponse;
import com.ecommerce.payment.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Payments")
@RequestMapping("/api/pay")
@RequiredArgsConstructor
public class PaymentLinkController {

    private final PaymentService paymentService;

    @Operation(summary = "Get bank transfer details for the remaining amount through a payment link, no login needed")
    @GetMapping("/{token}")
    public ApiResponse<PaymentInfoResponse> info(@PathVariable String token) {
        return ApiResponse.ok(paymentService.linkInfo(token));
    }
}
