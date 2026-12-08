package com.ecommerce.order.service;

import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.order.dto.admin.AdminOrderResponse;
import com.ecommerce.order.dto.admin.AdminOrderSummaryResponse;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.entity.PaymentStatus;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.order.repository.OrderStatusHistoryRepository;
import com.ecommerce.user.entity.User;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AdminOrderService {

    private static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Sort NEWEST = Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id"));

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final OrderLifecycleService lifecycleService;

    @Transactional(readOnly = true)
    public PageResponse<AdminOrderSummaryResponse> list(OrderStatus status, PaymentStatus paymentStatus, String keyword,
                                                        LocalDate from, LocalDate to, int page, int size) {
        Specification<Order> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (paymentStatus != null) {
                predicates.add(cb.equal(root.get("paymentStatus"), paymentStatus));
            }
            if (keyword != null && !keyword.isBlank()) {
                String value = keyword.trim();
                predicates.add(cb.or(
                        cb.equal(root.get("code"), value.toUpperCase(Locale.ROOT)),
                        cb.equal(root.get("address").get("recipientPhone"), value),
                        cb.equal(cb.lower(root.get("user").get("email")), value.toLowerCase(Locale.ROOT))));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), from.atStartOfDay(SHOP_ZONE).toInstant()));
            }
            if (to != null) {
                predicates.add(cb.lessThan(root.get("createdAt"), to.plusDays(1).atStartOfDay(SHOP_ZONE).toInstant()));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        return PageResponse.of(orderRepository.findAll(spec, PageRequest.of(page, size, NEWEST)),
                OrderMapper::toAdminSummary);
    }

    @Transactional(readOnly = true)
    public AdminOrderResponse get(String code) {
        return toResponse(find(code));
    }

    @Transactional
    public AdminOrderResponse updateStatus(String code, OrderStatus status, String note, Long adminId) {
        Order order = find(code);
        String cleanNote = note == null || note.isBlank() ? null : note.trim();
        lifecycleService.changeStatus(order, status, adminId, cleanNote);
        return toResponse(find(code));
    }

    @Transactional
    public AdminOrderResponse updatePaymentStatus(String code, PaymentStatus status, String note, Long adminId) {
        if (status != PaymentStatus.REFUNDED) {
            throw new BadRequestException("Only REFUNDED can be set manually for now");
        }
        Order order = find(code);
        lifecycleService.markRefunded(order, adminId, note == null || note.isBlank() ? null : note.trim());
        return toResponse(find(code));
    }

    private AdminOrderResponse toResponse(Order order) {
        User customer = order.getUser();
        List<String> next = OrderStatusFlow.next(order.getStatus()).stream().map(Enum::name).sorted().toList();
        return new AdminOrderResponse(
                OrderMapper.toResponse(order, historyRepository.findByOrderIdOrderByCreatedAtAscIdAsc(order.getId())),
                customer.getId(), customer.getEmail(), customer.getFullName(), next);
    }

    private Order find(String code) {
        return orderRepository.findByCode(code.toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new NotFoundException("Order not found"));
    }
}
