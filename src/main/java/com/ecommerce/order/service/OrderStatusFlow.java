package com.ecommerce.order.service;

import com.ecommerce.order.entity.OrderStatus;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public final class OrderStatusFlow {

    private static final Map<OrderStatus, Set<OrderStatus>> NEXT = Map.of(
            OrderStatus.PENDING, EnumSet.of(OrderStatus.CONFIRMED, OrderStatus.CANCELLED),
            OrderStatus.CONFIRMED, EnumSet.of(OrderStatus.SHIPPING, OrderStatus.CANCELLED),
            OrderStatus.SHIPPING, EnumSet.of(OrderStatus.DELIVERED, OrderStatus.RETURNED),
            OrderStatus.DELIVERED, EnumSet.of(OrderStatus.RETURNED),
            OrderStatus.CANCELLED, EnumSet.noneOf(OrderStatus.class),
            OrderStatus.RETURNED, EnumSet.noneOf(OrderStatus.class));

    private OrderStatusFlow() {
    }

    public static Set<OrderStatus> next(OrderStatus from) {
        return NEXT.get(from);
    }

    public static boolean canMove(OrderStatus from, OrderStatus to) {
        return NEXT.get(from).contains(to);
    }

    public static boolean customerCanCancel(OrderStatus status) {
        return status == OrderStatus.PENDING;
    }
}
