package com.ecommerce.notification.service;

import com.ecommerce.address.entity.Address;
import com.ecommerce.notification.config.MailProperties;
import com.ecommerce.notification.event.EmailRequestedEvent;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderItem;
import com.ecommerce.order.entity.OrderStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Locale;

@Component
@RequiredArgsConstructor
public class OrderNotifier {

    private final ApplicationEventPublisher publisher;
    private final MailProperties mailProperties;

    private static final java.time.format.DateTimeFormatter DEADLINE = java.time.format.DateTimeFormatter
            .ofPattern("HH:mm dd/MM/yyyy").withZone(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));

    public void orderPlaced(Order order) {
        StringBuilder body = new StringBuilder();
        body.append("Hi ").append(order.getUser().getFullName()).append(",\n\n")
                .append("Thank you for your order ").append(order.getCode()).append(". We will confirm it shortly.\n\n");
        for (OrderItem item : order.getItems()) {
            body.append("- ").append(item.getItemName()).append(" (").append(item.getColor()).append(" / ")
                    .append(item.getSize()).append(") x").append(item.getQuantity()).append(": ")
                    .append(money(item.getLineTotal())).append('\n');
        }
        body.append("\nSubtotal: ").append(money(order.getSubtotal()))
                .append("\nShipping fee: ").append(money(order.getShippingFee()))
                .append("\nTotal: ").append(money(order.getTotal()))
                .append("\nPayment method: ").append(order.getPaymentMethod())
                .append("\n\nShip to: ").append(describe(order.getAddress()))
                .append("\n\nTrack your order: ").append(orderLink(order))
                .append('\n');
        publish(order, "Order " + order.getCode() + " has been placed", body.toString());
    }

    public void statusChanged(Order order, OrderStatus status, String note) {
        String headline = switch (status) {
            case CONFIRMED -> "has been confirmed and is being prepared";
            case SHIPPING -> "is on the way";
            case DELIVERED -> "has been delivered, thank you for shopping with us";
            case CANCELLED -> "has been cancelled";
            case RETURNED -> "has been marked as returned";
            case PENDING -> "is pending";
        };
        StringBuilder body = new StringBuilder();
        body.append("Hi ").append(order.getUser().getFullName()).append(",\n\n")
                .append("Your order ").append(order.getCode()).append(' ').append(headline).append(".\n");
        if (note != null && !note.isBlank()) {
            body.append("Note: ").append(note).append('\n');
        }
        body.append("\nTotal: ").append(money(order.getTotal()))
                .append("\nDetails: ").append(orderLink(order)).append('\n');
        publish(order, "Order " + order.getCode() + " is now " + status, body.toString());
    }

    public void paymentReceived(Order order, long amount, long remaining, String paymentLinkToken) {
        StringBuilder body = new StringBuilder();
        body.append("Hi ").append(order.getUser().getFullName()).append(",\n\n")
                .append("We received your bank transfer of ").append(money(amount))
                .append(" for order ").append(order.getCode()).append(".\n");
        if (remaining > 0) {
            body.append("Your order total is ").append(money(order.getTotal())).append(", please transfer the remaining ")
                    .append(money(remaining)).append(" with the content ").append(order.getCode()).append(".\n");
            if (order.getPaymentExpiresAt() != null) {
                body.append("Deadline: ").append(DEADLINE.format(order.getPaymentExpiresAt()))
                        .append(" (Vietnam time). The order is cancelled and refunded if it is not fully paid by then.\n");
            }
            if (paymentLinkToken != null) {
                body.append("Pay the rest with a QR code, no login needed: ")
                        .append(mailProperties.link("/pay/" + paymentLinkToken)).append('\n');
            }
        } else {
            body.append("Your order is now paid and will be confirmed shortly.\n");
        }
        body.append("\nDetails: ").append(orderLink(order)).append('\n');
        publish(order, remaining > 0
                ? "Partial payment received for order " + order.getCode()
                : "Payment received for order " + order.getCode(), body.toString());
    }

    private void publish(Order order, String subject, String body) {
        publisher.publishEvent(new EmailRequestedEvent(new EmailMessage(order.getUser().getEmail(), subject, body)));
    }

    private String orderLink(Order order) {
        return mailProperties.link("/orders/" + order.getCode());
    }

    private static String describe(Address a) {
        return a.getRecipientName() + ", " + a.getRecipientPhone() + ", " + a.getStreetAddress() + ", "
                + a.getWard() + ", " + a.getProvince();
    }

    public static String money(long amount) {
        DecimalFormatSymbols symbols = new DecimalFormatSymbols(Locale.ROOT);
        symbols.setGroupingSeparator('.');
        return new DecimalFormat("#,##0", symbols).format(amount) + " VND";
    }
}
