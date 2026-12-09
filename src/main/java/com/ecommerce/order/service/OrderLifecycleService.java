package com.ecommerce.order.service;

import com.ecommerce.catalog.entity.ItemModel;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.inventory.entity.StockMovementReason;
import com.ecommerce.inventory.service.InventoryService;
import com.ecommerce.notification.service.OrderNotifier;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderItem;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.entity.OrderStatusHistory;
import com.ecommerce.order.entity.PaymentMethod;
import com.ecommerce.order.entity.PaymentStatus;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.order.repository.OrderStatusHistoryRepository;
import com.ecommerce.payment.entity.PaymentResult;
import com.ecommerce.payment.repository.PaymentRepository;
import com.ecommerce.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class OrderLifecycleService {

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final UserRepository userRepository;
    private final InventoryService inventoryService;
    private final OrderNotifier orderNotifier;
    private final PaymentRepository paymentRepository;

    @Transactional(propagation = Propagation.MANDATORY)
    public void recordPlaced(Order order, Long customerId) {
        record(order, null, OrderStatus.PENDING, customerId, "Order placed");
        orderNotifier.orderPlaced(order);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void changeStatus(Order order, OrderStatus target, Long actorId, String note) {
        OrderStatus current = order.getStatus();
        if (!OrderStatusFlow.canMove(current, target)) {
            throw new BusinessException("Cannot change order status from " + current + " to " + target);
        }
        if (target == OrderStatus.CONFIRMED && order.getPaymentMethod() == PaymentMethod.BANK_QR
                && order.getPaymentStatus() != PaymentStatus.PAID) {
            throw new BusinessException("Bank transfer orders must be paid before they can be confirmed");
        }

        List<OrderItem> items = order.getItems().stream().sorted(Comparator.comparing(OrderItem::getId)).toList();
        order.setStatus(target);
        if (target == OrderStatus.CANCELLED) {
            order.setCancelReason(note);
        }
        if (target == OrderStatus.DELIVERED && order.getPaymentMethod() == PaymentMethod.COD) {
            order.setPaymentStatus(PaymentStatus.PAID);
            order.setPaidAt(Instant.now());
        }
        orderRepository.flush();
        record(order, current, target, actorId, note);
        orderNotifier.statusChanged(order, target, note);
        if (target == OrderStatus.CANCELLED && order.getPaymentStatus() != PaymentStatus.PAID) {
            long partial = paymentRepository.sumByOrderAndResult(order.getId(), PaymentResult.APPLIED);
            if (partial > 0) {
                record(order, target, target, null,
                        "Partial payment of " + OrderNotifier.money(partial) + " was received, refund required");
            }
        }

        StockMovementReason restockReason = switch (target) {
            case CANCELLED -> StockMovementReason.ORDER_CANCELLED;
            case RETURNED -> StockMovementReason.ORDER_RETURNED;
            default -> null;
        };
        if (restockReason != null) {
            items.stream()
                    .sorted(Comparator.comparing(i -> i.getModel().getId()))
                    .forEach(i -> {
                        ItemModel model = i.getModel();
                        inventoryService.adjust(model, i.getQuantity(), restockReason, order);
                    });
        }
        historyRepository.flush();
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void markRefunded(Order order, Long actorId, String note) {
        if (order.getStatus() != OrderStatus.RETURNED && order.getStatus() != OrderStatus.CANCELLED) {
            throw new BusinessException("Only returned or cancelled orders can be refunded");
        }
        boolean partiallyPaid = order.getPaymentStatus() != PaymentStatus.REFUNDED
                && paymentRepository.sumByOrderAndResult(order.getId(), PaymentResult.APPLIED) > 0;
        if (order.getPaymentStatus() != PaymentStatus.PAID && !partiallyPaid) {
            throw new BusinessException("Only paid orders can be refunded, current payment status is "
                    + order.getPaymentStatus());
        }
        order.setPaymentStatus(PaymentStatus.REFUNDED);
        orderRepository.flush();
        record(order, order.getStatus(), order.getStatus(), actorId,
                note == null ? "Payment refunded" : "Payment refunded: " + note);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void recordNote(Order order, Long actorId, String note) {
        record(order, order.getStatus(), order.getStatus(), actorId, note);
    }

    private void record(Order order, OrderStatus from, OrderStatus to, Long actorId, String note) {
        OrderStatusHistory history = new OrderStatusHistory();
        history.setOrder(order);
        history.setFromStatus(from);
        history.setToStatus(to);
        history.setChangedBy(actorId == null ? null : userRepository.getReferenceById(actorId));
        history.setNote(note);
        historyRepository.saveAndFlush(history);
    }
}
