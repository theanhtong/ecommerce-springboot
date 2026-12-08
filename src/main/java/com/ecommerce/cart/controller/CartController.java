package com.ecommerce.cart.controller;

import com.ecommerce.cart.dto.AddCartItemRequest;
import com.ecommerce.cart.dto.CartResponse;
import com.ecommerce.cart.dto.UpdateCartItemRequest;
import com.ecommerce.cart.service.CartService;
import com.ecommerce.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@Tag(name = "Cart")
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @Operation(summary = "Get the cart with line availability")
    @GetMapping
    public ApiResponse<CartResponse> get(@AuthenticationPrincipal Jwt jwt) {
        return ApiResponse.ok(cartService.getCart(userId(jwt)));
    }

    @Operation(summary = "Add a model to the cart or increase its quantity")
    @PostMapping("/items")
    public ApiResponse<CartResponse> add(@AuthenticationPrincipal Jwt jwt,
                                         @Valid @RequestBody AddCartItemRequest request) {
        return ApiResponse.ok(cartService.addItem(userId(jwt), request), "Added to cart");
    }

    @Operation(summary = "Change the quantity of a cart line")
    @PatchMapping("/items/{cartItemId}")
    public ApiResponse<CartResponse> update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long cartItemId,
                                            @Valid @RequestBody UpdateCartItemRequest request) {
        return ApiResponse.ok(cartService.updateQuantity(userId(jwt), cartItemId, request.quantity()),
                "Cart updated");
    }

    @Operation(summary = "Remove a cart line")
    @DeleteMapping("/items/{cartItemId}")
    public ApiResponse<CartResponse> remove(@AuthenticationPrincipal Jwt jwt, @PathVariable Long cartItemId) {
        return ApiResponse.ok(cartService.removeItem(userId(jwt), cartItemId), "Removed from cart");
    }

    @Operation(summary = "Remove several cart lines")
    @DeleteMapping("/items")
    public ApiResponse<CartResponse> removeMany(@AuthenticationPrincipal Jwt jwt,
                                                @RequestParam @NotEmpty @Size(max = 50) List<Long> ids) {
        return ApiResponse.ok(cartService.removeItems(userId(jwt), ids), "Removed from cart");
    }

    @Operation(summary = "Remove every cart line")
    @DeleteMapping
    public ApiResponse<CartResponse> clear(@AuthenticationPrincipal Jwt jwt) {
        return ApiResponse.ok(cartService.clear(userId(jwt)), "Cart cleared");
    }

    private static Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
