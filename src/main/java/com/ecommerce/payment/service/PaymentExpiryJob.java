package com.ecommerce.payment.service;

import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.entity.PaymentMethod;
import com.ecommerce.order.entity.PaymentStatus;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.order.service.OrderLifecycleService;
import com.ecommerce.payment.config.PaymentProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentExpiryJob {

    public static final String EXPIRED_NOTE = "Payment not received in time";
    private static final int BATCH = 100;

    private final PaymentProperties properties;
    private final OrderRepository orderRepository;
    private final OrderLifecycleService lifecycleService;
    private final TransactionTemplate transactionTemplate;

    @Scheduled(fixedDelay = 60_000, initialDelay = 30_000)
    public void scheduled() {
        if (!properties.expiryJobEnabled()) {
            return;
        }
        try {
            expireOverdue(Instant.now());
        } catch (RuntimeException e) {
            log.error("Payment expiry job failed", e);
        }
    }

    public int expireOverdue(Instant now) {
        List<Long> ids = orderRepository.findOverdueBankTransferIds(now, PageRequest.of(0, BATCH));
        int cancelled = 0;
        for (Long id : ids) {
            try {
                Boolean done = transactionTemplate.execute(status -> {
                    Order order = orderRepository.findById(id).orElse(null);
                    if (order == null || order.getPaymentMethod() != PaymentMethod.BANK_QR
                            || order.getPaymentStatus() != PaymentStatus.UNPAID
                            || order.getStatus() != OrderStatus.PENDING
                            || order.getPaymentExpiresAt() == null || !order.getPaymentExpiresAt().isBefore(now)) {
                        return false;
                    }
                    order.setPaymentStatus(PaymentStatus.FAILED);
                    lifecycleService.changeStatus(order, OrderStatus.CANCELLED, null, EXPIRED_NOTE);
                    return true;
                });
                if (Boolean.TRUE.equals(done)) {
                    cancelled++;
                }
            } catch (OptimisticLockingFailureException e) {
                log.info("Order {} changed while expiring payment, skipped", id);
            }
        }
        if (cancelled > 0) {
            log.info("Cancelled {} bank transfer orders with expired payment", cancelled);
        }
        return cancelled;
    }
}
