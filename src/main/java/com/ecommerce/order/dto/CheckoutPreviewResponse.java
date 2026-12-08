package com.ecommerce.order.dto;

import java.util.List;

public record CheckoutPreviewResponse(
        List<CheckoutLineResponse> lines,
        long subtotal,
        long shippingFee,
        long total,
        boolean canPlaceOrder
) {
}
