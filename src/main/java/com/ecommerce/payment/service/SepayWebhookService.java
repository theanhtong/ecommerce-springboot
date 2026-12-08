package com.ecommerce.payment.service;

import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.common.exception.UnauthorizedException;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.payment.config.PaymentProperties;
import com.ecommerce.payment.dto.SepayWebhookPayload;
import com.ecommerce.payment.entity.Payment;
import com.ecommerce.payment.entity.PaymentResult;
import com.ecommerce.payment.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

@Slf4j
@Service
@RequiredArgsConstructor
public class SepayWebhookService {

    public static final String PROVIDER = "SEPAY";

    private static final Pattern ORDER_CODE = Pattern.compile("DH[0-9]{6}[A-Z2-9]{6}", Pattern.CASE_INSENSITIVE);
    private static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter SEPAY_DATE = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final PaymentProperties properties;
    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final PaymentApplier paymentApplier;
    private final JsonMapper jsonMapper;

    public void authenticate(String authorization) {
        String expected = properties.bankTransferEnabled() ? properties.sepay().webhookApiKey() : null;
        String given = authorization == null ? "" : authorization.trim();
        if (given.regionMatches(true, 0, "Apikey ", 0, 7)) {
            given = given.substring(7).trim();
        } else {
            given = "";
        }
        if (expected == null || given.isEmpty() || !MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8), given.getBytes(StandardCharsets.UTF_8))) {
            throw new UnauthorizedException("Invalid webhook API key");
        }
    }

    @Transactional
    public String handle(String body) {
        SepayWebhookPayload payload = parse(body);
        if (!"in".equalsIgnoreCase(payload.transferType())) {
            return "Ignored outgoing transfer";
        }
        String account = properties.sepay().accountNumber();
        if (!account.equals(payload.accountNumber()) && !account.equals(payload.subAccount())) {
            log.warn("SePay webhook {} for unknown account {} ignored", payload.id(), payload.accountNumber());
            return "Ignored transfer to another account";
        }
        String txnId = String.valueOf(payload.id());
        if (paymentRepository.existsByProviderAndProviderTxnId(PROVIDER, txnId)) {
            return "Duplicate transaction ignored";
        }

        Payment payment = new Payment();
        payment.setProvider(PROVIDER);
        payment.setProviderTxnId(txnId);
        payment.setAmount(payload.transferAmount());
        payment.setTransferContent(truncate(payload.content(), 255));
        payment.setGateway(truncate(payload.gateway(), 50));
        payment.setReferenceCode(truncate(payload.referenceCode(), 100));
        payment.setTransactionAt(parseDate(payload.transactionDate()));
        payment.setRawPayload(body);

        Optional<String> code = findOrderCode(payload);
        Optional<Order> order = code.flatMap(orderRepository::findWithLockByCode);
        if (order.isEmpty()) {
            payment.setResult(PaymentResult.UNMATCHED);
            payment.setNote(code.map(c -> "Order " + c + " not found").orElse("No order code in transfer content"));
            paymentRepository.saveAndFlush(payment);
            log.warn("SePay transaction {} of {} could not be matched: {}", txnId, payload.transferAmount(),
                    payment.getNote());
            return "Payment recorded without a matching order";
        }
        paymentApplier.apply(payment, order.get(), null);
        log.info("SePay transaction {} of {} applied to order {} as {}", txnId, payload.transferAmount(),
                order.get().getCode(), payment.getResult());
        return "Payment recorded as " + payment.getResult();
    }

    private SepayWebhookPayload parse(String body) {
        SepayWebhookPayload payload;
        try {
            payload = jsonMapper.readValue(body, SepayWebhookPayload.class);
        } catch (JacksonException e) {
            throw new BadRequestException("Invalid webhook payload");
        }
        if (payload == null || payload.id() == null || payload.transferAmount() == null
                || payload.transferAmount() <= 0) {
            throw new BadRequestException("Webhook payload is missing id or transferAmount");
        }
        return payload;
    }

    static Optional<String> findOrderCode(SepayWebhookPayload payload) {
        return Stream.of(payload.code(), payload.content(), payload.description())
                .filter(s -> s != null && !s.isBlank())
                .map(ORDER_CODE::matcher)
                .filter(Matcher::find)
                .map(m -> m.group().toUpperCase(Locale.ROOT))
                .findFirst();
    }

    private static Instant parseDate(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalDateTime.parse(value.trim(), SEPAY_DATE).atZone(SHOP_ZONE).toInstant();
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private static String truncate(String value, int max) {
        return value == null || value.length() <= max ? value : value.substring(0, max);
    }
}
