package com.ecommerce.cart.dto;

import java.util.List;

public record CartResponse(
        List<CartItemResponse> items,
        int lineCount,
        int totalQuantity,
        long purchasableSubtotal
) {
}
