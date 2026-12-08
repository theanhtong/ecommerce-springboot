package com.ecommerce.payment.dto;

import com.ecommerce.order.entity.PaymentStatus;

import java.time.Instant;

public record PaymentInfoResponse(
        String orderCode,
        PaymentStatus paymentStatus,
        long amount,
        long paidAmount,
        long remainingAmount,
        String bankName,
        String accountNumber,
        String accountName,
        String transferContent,
        String qrImageUrl,
        Instant expiresAt
) {
}
