package com.ecommerce.order.service;

import com.ecommerce.address.dto.AddressRequest;
import com.ecommerce.address.entity.Address;
import com.ecommerce.address.repository.AddressRepository;
import com.ecommerce.address.service.AddressService;
import com.ecommerce.catalog.entity.ItemModel;
import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.inventory.entity.StockMovementReason;
import com.ecommerce.inventory.service.InventoryService;
import com.ecommerce.order.dto.admin.UpdateOrderAddressRequest;
import com.ecommerce.order.dto.admin.UpdateOrderItemsRequest;
import com.ecommerce.order.entity.OrderItem;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.order.dto.admin.AdminOrderResponse;
import com.ecommerce.order.dto.admin.AdminOrderSummaryResponse;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.entity.PaymentStatus;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.payment.entity.PaymentResult;
import com.ecommerce.payment.repository.PaymentRepository;
import com.ecommerce.order.repository.OrderStatusHistoryRepository;
import com.ecommerce.user.entity.User;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AdminOrderService {

    private static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Sort NEWEST = Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id"));

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final OrderLifecycleService lifecycleService;
    private final AddressRepository addressRepository;
    private final InventoryService inventoryService;
    private final PaymentRepository paymentRepository;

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

    @Transactional
    public AdminOrderResponse updateAddress(String code, UpdateOrderAddressRequest request, Long adminId) {
        Order order = find(code);
        ensureEditable(order);
        AddressRequest input = request.address();
        Address current = order.getAddress();
        Address copy = new Address();
        copy.setUser(order.getUser());
        copy.setRecipientName(input.recipientName().trim());
        copy.setRecipientPhone(AddressService.normalizePhone(input.recipientPhone()));
        copy.setProvince(input.province().trim());
        copy.setWard(input.ward().trim());
        copy.setStreetAddress(input.streetAddress().trim());
        copy.setDefault(false);
        copy.setDeletedAt(Instant.now());
        if (sameAddress(current, copy)) {
            throw new BadRequestException("New address is the same as the current one");
        }
        addressRepository.save(copy);
        order.setAddress(copy);
        orderRepository.flush();

        String summary = "Admin changed shipping address from [" + describe(current) + "] to [" + describe(copy) + "]";
        lifecycleService.recordNote(order, adminId, withNote(summary, request.note()));
        return toResponse(find(code));
    }

    @Transactional
    public AdminOrderResponse updateItems(String code, UpdateOrderItemsRequest request, Long adminId) {
        Order order = find(code);
        ensureEditable(order);
        if (order.getPaymentStatus() != PaymentStatus.UNPAID) {
            throw new BusinessException("Items of a paid order cannot be changed");
        }
        if (paymentRepository.sumByOrderAndResult(order.getId(), PaymentResult.APPLIED) > 0) {
            throw new BusinessException("Items cannot be changed after a bank transfer was received for this order");
        }

        Map<Long, Integer> changes = new LinkedHashMap<>();
        for (UpdateOrderItemsRequest.ItemChange change : request.items()) {
            if (changes.put(change.orderItemId(), change.quantity()) != null) {
                throw new BadRequestException("Order item " + change.orderItemId() + " is listed more than once");
            }
        }
        Map<Long, OrderItem> byId = new HashMap<>();
        order.getItems().forEach(i -> byId.put(i.getId(), i));
        for (Long id : changes.keySet()) {
            if (!byId.containsKey(id)) {
                throw new NotFoundException("Order item " + id + " not found in this order");
            }
        }

        List<StockChange> stockChanges = new ArrayList<>();
        List<String> descriptions = new ArrayList<>();
        int remaining = 0;
        for (OrderItem item : order.getItems()) {
            Integer target = changes.get(item.getId());
            int quantity = target == null ? item.getQuantity() : target;
            if (quantity > 0) {
                remaining++;
            }
        }
        if (remaining == 0) {
            throw new BusinessException("An order must keep at least one item, cancel the order instead");
        }

        for (Map.Entry<Long, Integer> entry : changes.entrySet()) {
            OrderItem item = byId.get(entry.getKey());
            int oldQty = item.getQuantity();
            int newQty = entry.getValue();
            if (oldQty != newQty) {
                stockChanges.add(new StockChange(item.getModel(), oldQty - newQty));
                descriptions.add(item.getSku() + " x" + oldQty + " -> " + (newQty == 0 ? "removed" : "x" + newQty));
            }
        }
        if (stockChanges.isEmpty()) {
            throw new BadRequestException("No item quantity was changed");
        }
        Map<Long, Integer> available = inventoryService.quantities(
                stockChanges.stream().map(c -> c.model().getId()).toList());
        for (StockChange change : stockChanges) {
            if (change.delta() < 0 && available.getOrDefault(change.model().getId(), 0) < -change.delta()) {
                throw new BusinessException("Insufficient stock for SKU " + change.model().getSku());
            }
        }

        for (Map.Entry<Long, Integer> entry : changes.entrySet()) {
            OrderItem item = byId.get(entry.getKey());
            int newQty = entry.getValue();
            if (newQty == 0) {
                order.getItems().remove(item);
            } else if (newQty != item.getQuantity()) {
                item.setQuantity(newQty);
                item.setLineTotal(item.getUnitPrice() * newQty);
            }
        }

        long subtotal = order.getItems().stream().mapToLong(OrderItem::getLineTotal).sum();
        long oldTotal = order.getTotal();
        order.setSubtotal(subtotal);
        order.setTotal(subtotal + order.getShippingFee());
        orderRepository.flush();

        String summary = "Admin updated items: " + String.join("; ", descriptions)
                + ", total " + oldTotal + " -> " + order.getTotal();
        lifecycleService.recordNote(order, adminId, withNote(summary, request.note()));

        stockChanges.stream()
                .sorted(Comparator.comparing(c -> c.model().getId()))
                .forEach(c -> inventoryService.adjust(c.model(), c.delta(), StockMovementReason.ADMIN_ADJUST, order));
        return toResponse(find(code));
    }

    private static void ensureEditable(Order order) {
        if (order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.CONFIRMED) {
            throw new BusinessException("Only PENDING or CONFIRMED orders can be edited, current status is "
                    + order.getStatus());
        }
    }

    private static boolean sameAddress(Address a, Address b) {
        return a.getRecipientName().equals(b.getRecipientName())
                && a.getRecipientPhone().equals(b.getRecipientPhone())
                && a.getProvince().equals(b.getProvince())
                && a.getWard().equals(b.getWard())
                && a.getStreetAddress().equals(b.getStreetAddress());
    }

    private static String describe(Address a) {
        return a.getRecipientName() + ", " + a.getRecipientPhone() + ", " + a.getStreetAddress() + ", "
                + a.getWard() + ", " + a.getProvince();
    }

    private static String withNote(String summary, String note) {
        String text = note == null || note.isBlank() ? summary : summary + ". Note: " + note.trim();
        return text.length() > 1000 ? text.substring(0, 997) + "..." : text;
    }

    private record StockChange(ItemModel model, int delta) {
    }

    private AdminOrderResponse toResponse(Order order) {
        User customer = order.getUser();
        List<String> next = OrderStatusFlow.next(order.getStatus()).stream().map(Enum::name).sorted().toList();
        return new AdminOrderResponse(
                OrderMapper.toResponse(order, historyRepository.findByOrderIdOrderByCreatedAtAscIdAsc(order.getId()),
                        paymentRepository.sumByOrderAndResult(order.getId(), PaymentResult.APPLIED)),
                customer.getId(), customer.getEmail(), customer.getFullName(), next);
    }

    private Order find(String code) {
        return orderRepository.findByCode(code.toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new NotFoundException("Order not found"));
    }
}
