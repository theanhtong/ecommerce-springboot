package com.ecommerce.order.service;

import com.ecommerce.address.entity.Address;
import com.ecommerce.order.dto.OrderAddressResponse;
import com.ecommerce.order.dto.OrderHistoryResponse;
import com.ecommerce.order.dto.OrderItemResponse;
import com.ecommerce.order.dto.OrderResponse;
import com.ecommerce.order.dto.OrderSummaryResponse;
import com.ecommerce.order.dto.admin.AdminOrderSummaryResponse;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderItem;
import com.ecommerce.order.entity.PaymentStatus;
import com.ecommerce.order.entity.OrderStatusHistory;

import java.util.Comparator;
import java.util.List;

public final class OrderMapper {

    private OrderMapper() {
    }

    public static OrderResponse toResponse(Order order, List<OrderStatusHistory> history, long paidAmount) {
        Address a = order.getAddress();
        OrderAddressResponse address = new OrderAddressResponse(a.getRecipientName(), a.getRecipientPhone(),
                String.join(", ", a.getStreetAddress(), a.getWard(), a.getProvince()));
        List<OrderItemResponse> items = sortedItems(order).stream()
                .map(i -> new OrderItemResponse(i.getId(), i.getModel().getId(), i.getItemName(), i.getSku(), i.getColor(),
                        i.getSize(), i.getImageUrl(), i.getUnitPrice(), i.getQuantity(), i.getLineTotal()))
                .toList();
        List<OrderHistoryResponse> historyResponses = history.stream()
                .map(h -> new OrderHistoryResponse(h.getFromStatus(), h.getToStatus(),
                        h.getChangedBy() == null ? "SYSTEM" : h.getChangedBy().getRole().name(),
                        h.getNote(), h.getCreatedAt()))
                .toList();
        return new OrderResponse(order.getCode(), order.getStatus(), order.getPaymentMethod(),
                order.getPaymentStatus(), order.getSubtotal(), order.getShippingFee(), order.getTotal(), paidAmount,
                order.getNote(), order.getCancelReason(), OrderStatusFlow.customerCanCancel(order.getStatus())
                        && order.getPaymentStatus() != PaymentStatus.PAID && paidAmount == 0,
                address, items, historyResponses, order.getPaidAt(), order.getCreatedAt(), order.getUpdatedAt());
    }

    public static OrderSummaryResponse toSummary(Order order) {
        List<OrderItem> items = sortedItems(order);
        OrderItem first = items.isEmpty() ? null : items.getFirst();
        return new OrderSummaryResponse(order.getCode(), order.getStatus(), order.getPaymentMethod(),
                order.getPaymentStatus(), order.getTotal(), totalQuantity(items),
                first == null ? null : first.getItemName(), first == null ? null : first.getImageUrl(),
                order.getCreatedAt());
    }

    public static AdminOrderSummaryResponse toAdminSummary(Order order) {
        return new AdminOrderSummaryResponse(order.getCode(), order.getStatus(), order.getPaymentMethod(),
                order.getPaymentStatus(), order.getTotal(), totalQuantity(order.getItems()),
                order.getUser().getEmail(), order.getAddress().getRecipientName(),
                order.getAddress().getRecipientPhone(), order.getCreatedAt(), order.getUpdatedAt());
    }

    private static List<OrderItem> sortedItems(Order order) {
        return order.getItems().stream().sorted(Comparator.comparing(OrderItem::getId)).toList();
    }

    private static int totalQuantity(List<OrderItem> items) {
        return items.stream().mapToInt(OrderItem::getQuantity).sum();
    }
}
