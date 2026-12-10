package com.ecommerce.payment.service;

import com.ecommerce.auth.service.RefreshTokenGenerator;
import com.ecommerce.notification.service.OrderNotifier;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.entity.PaymentStatus;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.order.service.OrderLifecycleService;
import com.ecommerce.payment.config.PaymentProperties;
import com.ecommerce.payment.entity.Payment;
import com.ecommerce.payment.entity.PaymentResult;
import com.ecommerce.payment.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Component
@RequiredArgsConstructor
public class PaymentApplier {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final OrderLifecycleService lifecycleService;
    private final OrderNotifier orderNotifier;
    private final PaymentProperties properties;
    private final RefreshTokenGenerator tokenGenerator;

    @Transactional(propagation = Propagation.MANDATORY)
    public void apply(Payment payment, Order order, Long actorId) {
        payment.setOrder(order);
        String amount = OrderNotifier.money(payment.getAmount());
        Instant paidAt = payment.getTransactionAt() == null ? Instant.now() : payment.getTransactionAt();

        if (order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.RETURNED) {
            payment.setResult(PaymentResult.LATE);
            payment.setNote("Order was " + order.getStatus().name().toLowerCase() + ", refund required");
            paymentRepository.saveAndFlush(payment);
            if (order.getPaymentStatus() != PaymentStatus.PAID) {
                order.setPaymentStatus(PaymentStatus.PAID);
                order.setPaidAt(paidAt);
                order.setPaymentExpiresAt(null);
                orderRepository.flush();
            }
            lifecycleService.recordNote(order, actorId,
                    "Bank transfer of " + amount + " received after the order was closed, refund required");
            return;
        }
        if (order.getPaymentStatus() == PaymentStatus.PAID || order.getPaymentStatus() == PaymentStatus.REFUNDED) {
            payment.setResult(PaymentResult.EXCESS);
            payment.setNote("Order was already paid, refund required");
            paymentRepository.saveAndFlush(payment);
            lifecycleService.recordNote(order, actorId,
                    "Extra bank transfer of " + amount + " received, refund required");
            return;
        }

        payment.setResult(PaymentResult.APPLIED);
        paymentRepository.saveAndFlush(payment);
        long paid = paymentRepository.sumByOrderAndResult(order.getId(), PaymentResult.APPLIED);
        long remaining = order.getTotal() - paid;
        String paymentLinkToken = null;
        boolean waived = remaining > 0 && remaining <= properties.tolerance();
        if (remaining <= 0 || waived) {
            order.setPaymentExpiresAt(null);
            order.setPaymentStatus(PaymentStatus.PAID);
            order.setPaidAt(paidAt);
            if (remaining < 0) {
                payment.setNote("Overpaid by " + OrderNotifier.money(-remaining) + ", refund the difference");
            }
            if (waived) {
                order.setPaymentShortfall(remaining);
                payment.setNote("Underpaid by " + OrderNotifier.money(remaining) + ", within tolerance, treated as paid");
            }
        } else {
            payment.setNote("Partial payment, " + OrderNotifier.money(remaining) + " remaining");
            if (actorId != null && !order.isPaymentExtended()) {
                paymentLinkToken = tokenGenerator.generate();
                order.setPaymentLinkTokenHash(tokenGenerator.hash(paymentLinkToken));
                order.setPaymentExtended(true);
                order.setPaymentExpiresAt(Instant.now().plus(properties.assignExpireAfter()));
            } else if (!order.isPaymentExtended()) {
                order.setPaymentExpiresAt(Instant.now().plus(properties.expireAfter()));
            }
        }
        paymentRepository.flush();
        orderRepository.flush();
        lifecycleService.recordNote(order, actorId, remaining <= 0 || waived
                ? "Bank transfer of " + amount + " received, order is paid"
                + (remaining < 0 ? " (overpaid by " + OrderNotifier.money(-remaining) + ")" : "")
                + (waived ? " (short by " + OrderNotifier.money(remaining) + " within tolerance)" : "")
                : "Partial bank transfer of " + amount + " received, " + OrderNotifier.money(remaining) + " remaining");
        orderNotifier.paymentReceived(order, payment.getAmount(), waived ? 0 : Math.max(remaining, 0), paymentLinkToken);
    }
}
