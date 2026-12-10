package com.ecommerce.payment.service;

import com.ecommerce.auth.service.RefreshTokenGenerator;
import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.entity.PaymentMethod;
import com.ecommerce.order.entity.PaymentStatus;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.payment.config.PaymentProperties;
import com.ecommerce.payment.dto.PaymentInfoResponse;
import com.ecommerce.payment.dto.SepayWebhookPayload;
import com.ecommerce.payment.dto.admin.AdminPaymentResponse;
import com.ecommerce.payment.entity.Payment;
import com.ecommerce.payment.entity.PaymentResult;
import com.ecommerce.payment.repository.PaymentRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private static final Sort NEWEST = Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id"));

    private final PaymentProperties properties;
    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final PaymentApplier paymentApplier;
    private final RefreshTokenGenerator tokenGenerator;

    @Transactional(readOnly = true)
    public PaymentInfoResponse info(Long userId, String code) {
        Order order = orderRepository.findByCodeAndUserId(code.toUpperCase(Locale.ROOT), userId)
                .orElseThrow(() -> new NotFoundException("Order not found"));
        if (order.getPaymentMethod() != PaymentMethod.BANK_QR) {
            throw new BadRequestException("This order is paid on delivery");
        }
        return toInfo(order);
    }

    @Transactional(readOnly = true)
    public PaymentInfoResponse linkInfo(String token) {
        Order order = orderRepository.findByPaymentLinkTokenHash(tokenGenerator.hash(token))
                .orElseThrow(() -> new NotFoundException("Payment link is invalid or has expired"));
        return toInfo(order);
    }

    private PaymentInfoResponse toInfo(Order order) {
        PaymentProperties.Sepay sepay = properties.sepay();
        long paid = paymentRepository.sumByOrderAndResult(order.getId(), PaymentResult.APPLIED);
        long remaining = Math.max(order.getTotal() - paid, 0);
        boolean awaiting = order.getPaymentStatus() == PaymentStatus.UNPAID && remaining > 0
                && order.getStatus() == OrderStatus.PENDING
                && (order.getPaymentExpiresAt() == null || order.getPaymentExpiresAt().isAfter(Instant.now()))
                && properties.bankTransferEnabled();
        String qr = awaiting
                ? UriComponentsBuilder.fromUriString(sepay.qrBaseUrl())
                .queryParam("acc", sepay.accountNumber())
                .queryParam("bank", sepay.bank())
                .queryParam("amount", remaining)
                .queryParam("des", order.getCode())
                .encode()
                .toUriString()
                : null;
        return new PaymentInfoResponse(order.getCode(), order.getPaymentStatus(), order.getTotal(), paid, remaining,
                sepay.bank(), sepay.accountNumber(), sepay.accountName(), order.getCode(), qr,
                order.getPaymentExpiresAt());
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminPaymentResponse> list(PaymentResult result, String q, int page, int size) {
        Specification<Payment> spec = (root, query, cb) -> {
            Join<Object, Object> order = root.join("order", JoinType.LEFT);
            if (Long.class != query.getResultType() && long.class != query.getResultType()) {
                root.fetch("order", JoinType.LEFT);
            }
            List<Predicate> predicates = new ArrayList<>();
            if (result != null) {
                predicates.add(cb.equal(root.get("result"), result));
            }
            if (q != null && !q.isBlank()) {
                String like = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("transferContent")), like),
                        cb.like(cb.lower(root.get("referenceCode")), like),
                        cb.like(cb.lower(root.get("providerTxnId")), like),
                        cb.like(cb.lower(order.get("code")), like)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        return PageResponse.of(paymentRepository.findAll(spec, PageRequest.of(page, size, NEWEST)),
                PaymentService::toAdminResponse);
    }

    @Transactional
    public AdminPaymentResponse assign(Long paymentId, String orderCode, Long adminId) {
        Payment payment = paymentRepository.findWithOrderById(paymentId)
                .orElseThrow(() -> new NotFoundException("Payment not found"));
        if (payment.getResult() != PaymentResult.UNMATCHED) {
            throw new BusinessException("Only unmatched payments can be assigned to an order");
        }
        Order order = orderRepository.findWithLockByCode(orderCode.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new NotFoundException("Order not found"));
        payment.setNote(null);
        paymentApplier.apply(payment, order, adminId);
        return toAdminResponse(payment);
    }

    private static final JsonMapper RAW_PAYLOAD_READER = JsonMapper.builder().build();

    static AdminPaymentResponse toAdminResponse(Payment p) {
        SepayWebhookPayload raw = readRawPayload(p.getRawPayload());
        return new AdminPaymentResponse(p.getId(), p.getProvider(), p.getProviderTxnId(), p.getGateway(),
                p.getAmount(), p.getTransferContent(), p.getReferenceCode(),
                raw == null ? null : raw.accountNumber(), raw == null ? null : raw.subAccount(),
                raw == null ? null : raw.description(), p.getTransactionAt(), p.getResult(),
                p.getNote(), p.getOrder() == null ? null : p.getOrder().getCode(), p.getCreatedAt());
    }

    private static SepayWebhookPayload readRawPayload(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return RAW_PAYLOAD_READER.readValue(raw, SepayWebhookPayload.class);
        } catch (JacksonException e) {
            return null;
        }
    }
}
