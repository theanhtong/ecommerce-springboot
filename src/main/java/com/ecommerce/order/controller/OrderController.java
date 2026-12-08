package com.ecommerce.order.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.order.dto.CancelOrderRequest;
import com.ecommerce.order.dto.CheckoutPreviewResponse;
import com.ecommerce.order.dto.CheckoutRequest;
import com.ecommerce.order.dto.OrderResponse;
import com.ecommerce.order.dto.OrderSummaryResponse;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.service.CheckoutService;
import com.ecommerce.order.service.OrderService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final CheckoutService checkoutService;
    private final OrderService orderService;

    @PostMapping("/preview")
    public ApiResponse<CheckoutPreviewResponse> preview(@AuthenticationPrincipal Jwt jwt,
                                                        @Valid @RequestBody CheckoutRequest request) {
        return ApiResponse.ok(checkoutService.preview(userId(jwt), request));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<OrderResponse> place(@AuthenticationPrincipal Jwt jwt,
                                            @Valid @RequestBody CheckoutRequest request) {
        String code = checkoutService.place(userId(jwt), request);
        return ApiResponse.ok(orderService.get(userId(jwt), code), "Order placed successfully");
    }

    @GetMapping
    public ApiResponse<PageResponse<OrderSummaryResponse>> list(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) @Max(50) int size) {
        return ApiResponse.ok(orderService.list(userId(jwt), status, page, size));
    }

    @GetMapping("/{code}")
    public ApiResponse<OrderResponse> get(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
        return ApiResponse.ok(orderService.get(userId(jwt), code));
    }

    @PostMapping("/{code}/cancel")
    public ApiResponse<OrderResponse> cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable String code,
                                             @Valid @RequestBody(required = false) CancelOrderRequest request) {
        return ApiResponse.ok(orderService.cancel(userId(jwt), code, request == null ? null : request.reason()),
                "Order cancelled");
    }

    private static Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
