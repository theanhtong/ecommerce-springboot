package com.ecommerce.payment.dto.admin;

import com.ecommerce.payment.entity.PaymentResult;

import java.time.Instant;

public record AdminPaymentResponse(
        Long id,
        String provider,
        String providerTxnId,
        String gateway,
        long amount,
        String transferContent,
        String referenceCode,
        Instant transactionAt,
        PaymentResult result,
        String note,
        String orderCode,
        Instant createdAt
) {
}
