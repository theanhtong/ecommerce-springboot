package com.ecommerce.order.service;

import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.order.dto.OrderResponse;
import com.ecommerce.order.dto.OrderSummaryResponse;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.order.repository.OrderStatusHistoryRepository;
import com.ecommerce.payment.entity.PaymentResult;
import com.ecommerce.payment.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class OrderService {

    private static final Sort NEWEST = Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id"));

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final OrderLifecycleService lifecycleService;
    private final PaymentRepository paymentRepository;

    @Transactional(readOnly = true)
    public PageResponse<OrderSummaryResponse> list(Long userId, OrderStatus status, int page, int size) {
        Specification<Order> spec = (root, query, cb) -> status == null
                ? cb.equal(root.get("user").get("id"), userId)
                : cb.and(cb.equal(root.get("user").get("id"), userId), cb.equal(root.get("status"), status));
        return PageResponse.of(orderRepository.findAll(spec, PageRequest.of(page, size, NEWEST)),
                OrderMapper::toSummary);
    }

    @Transactional(readOnly = true)
    public OrderResponse get(Long userId, String code) {
        return toResponse(find(userId, code));
    }

    @Transactional
    public OrderResponse cancel(Long userId, String code, String reason) {
        Order order = find(userId, code);
        if (!OrderStatusFlow.customerCanCancel(order.getStatus())) {
            throw new BusinessException("Order can only be cancelled while it is pending, please contact the shop");
        }
        if (order.getPaymentStatus() == com.ecommerce.order.entity.PaymentStatus.PAID) {
            throw new BusinessException("Order has been paid, please contact the shop to cancel");
        }
        if (paymentRepository.sumByOrderAndResult(order.getId(), PaymentResult.APPLIED) > 0) {
            throw new BusinessException("Order has received a partial payment, please contact the shop to cancel");
        }
        String note = reason == null || reason.isBlank() ? "Cancelled by customer" : reason.trim();
        lifecycleService.changeStatus(order, OrderStatus.CANCELLED, userId, note);
        return toResponse(find(userId, code));
    }

    OrderResponse toResponse(Order order) {
        return OrderMapper.toResponse(order, historyRepository.findByOrderIdOrderByCreatedAtAscIdAsc(order.getId()),
                paymentRepository.sumByOrderAndResult(order.getId(), PaymentResult.APPLIED));
    }

    private Order find(Long userId, String code) {
        return orderRepository.findByCodeAndUserId(code.toUpperCase(java.util.Locale.ROOT), userId)
                .orElseThrow(() -> new NotFoundException("Order not found"));
    }
}
