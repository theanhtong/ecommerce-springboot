package com.ecommerce.payment;

import com.ecommerce.catalog.entity.Category;
import com.ecommerce.catalog.repository.CategoryRepository;
import com.ecommerce.notification.event.EmailRequestedEvent;
import com.ecommerce.notification.service.EmailMessage;
import com.ecommerce.payment.service.PaymentExpiryJob;
import com.ecommerce.support.IntegrationTest;
import com.ecommerce.user.entity.Role;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@RecordApplicationEvents
class PaymentFlowTest extends IntegrationTest {

    private static final String WEBHOOK = "/api/payments/sepay/webhook";
    private static final String KEY = "Apikey test-sepay-key";
    private static final AtomicLong TXN = new AtomicLong(System.nanoTime() % 1_000_000_000L);

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private PaymentExpiryJob expiryJob;

    @Autowired
    private ApplicationEvents events;

    private String adminToken;
    private String customerToken;
    private Long itemId;
    private Long modelId;
    private Long addressId;

    @BeforeEach
    void setUp() throws Exception {
        adminToken = loginAs(Role.ADMIN);
        customerToken = loginAs(Role.CUSTOMER);
        Category category = new Category();
        category.setName("Payment test");
        category.setSlug("payment-test-" + UUID.randomUUID());
        Long categoryId = categoryRepository.save(category).getId();
        String item = mvc.perform(as(adminToken, post("/api/admin/items")).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"categoryId":%d,"name":"Áo Payment Test","status":"ACTIVE","models":[
                                  {"color":"Xanh","size":"M","price":200000,"quantity":5,"images":["/p.jpg"]}]}
                                """.formatted(categoryId)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        itemId = id(item, "$.data.id");
        modelId = id(item, "$.data.models[0].id");
        addressId = id(mvc.perform(as(customerToken, post("/api/addresses")).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"recipientName":"Trần Thị B","recipientPhone":"0987654321",
                                 "province":"Hà Nội","ward":"Phường Hàng Bạc","streetAddress":"5 Hàng Bạc"}
                                """))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.data.id");
    }

    @Test
    void bankTransferCheckoutShowsQrPaymentInfo() throws Exception {
        String code = placeBankTransfer(1);
        mvc.perform(as(customerToken, get("/api/orders/{code}/payment", code)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.paymentStatus").value("UNPAID"))
                .andExpect(jsonPath("$.data.amount").value(230000))
                .andExpect(jsonPath("$.data.remainingAmount").value(230000))
                .andExpect(jsonPath("$.data.bankName").value("MBBank"))
                .andExpect(jsonPath("$.data.accountNumber").value("0123456789"))
                .andExpect(jsonPath("$.data.transferContent").value(code))
                .andExpect(jsonPath("$.data.qrImageUrl").value("https://qr.sepay.vn/img?acc=0123456789&bank=MBBank&amount=230000&des=" + code))
                .andExpect(jsonPath("$.data.expiresAt").isNotEmpty());

        String cod = place("COD", 1);
        mvc.perform(as(customerToken, get("/api/orders/{code}/payment", cod)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This order is paid on delivery"));
        mvc.perform(as(loginAs(Role.CUSTOMER), get("/api/orders/{code}/payment", code)))
                .andExpect(status().isNotFound());
    }

    @Test
    void webhookRequiresTheApiKey() throws Exception {
        String body = payload(1L, "DH261208ABCDEF", 1000, "in", "0123456789");
        mvc.perform(post(WEBHOOK).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        mvc.perform(post(WEBHOOK).header("Authorization", "Apikey wrong").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        mvc.perform(post(WEBHOOK).header("Authorization", "Bearer test-sepay-key").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        mvc.perform(post(WEBHOOK).header("Authorization", KEY).contentType(MediaType.APPLICATION_JSON).content("not json"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void fullTransferMarksOrderPaidOnce() throws Exception {
        String code = placeBankTransfer(1);
        mvc.perform(as(adminToken, patch("/api/admin/orders/{code}/status", code)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CONFIRMED\"}"))
                .andExpect(status().isConflict());

        long txn = TXN.incrementAndGet();
        String body = payload(txn, "MBVCB.123 " + code.toLowerCase() + " chuyen tien", 230000, "in", "0123456789");
        webhook(body).andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Payment recorded as APPLIED"));
        webhook(body).andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Duplicate transaction ignored"));

        mvc.perform(as(customerToken, get("/api/orders/{code}", code)))
                .andExpect(jsonPath("$.data.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.data.paidAt").isNotEmpty())
                .andExpect(jsonPath("$.data.cancellable").value(false))
                .andExpect(jsonPath("$.data.history[1].changedBy").value("SYSTEM"))
                .andExpect(jsonPath("$.data.history[1].note").value("Bank transfer of 230.000 VND received, order is paid"));
        mvc.perform(as(customerToken, get("/api/orders/{code}/payment", code)))
                .andExpect(jsonPath("$.data.paidAmount").value(230000))
                .andExpect(jsonPath("$.data.remainingAmount").value(0))
                .andExpect(jsonPath("$.data.qrImageUrl").value(nullValue()));
        mvc.perform(as(customerToken, post("/api/orders/{code}/cancel", code)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Order has been paid, please contact the shop to cancel"));
        mvc.perform(as(adminToken, patch("/api/admin/orders/{code}/status", code)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CONFIRMED\"}"))
                .andExpect(status().isOk());

        webhook(payload(TXN.incrementAndGet(), code, 50000, "in", "0123456789"))
                .andExpect(jsonPath("$.message").value("Payment recorded as EXCESS"));
        mvc.perform(as(adminToken, get("/api/admin/payments")).param("q", code))
                .andExpect(jsonPath("$.data.totalElements").value(2))
                .andExpect(jsonPath("$.data.content[0].result").value("EXCESS"))
                .andExpect(jsonPath("$.data.content[0].note").value("Order was already paid, refund required"))
                .andExpect(jsonPath("$.data.content[1].result").value("APPLIED"))
                .andExpect(jsonPath("$.data.content[1].orderCode").value(code))
                .andExpect(jsonPath("$.data.content[1].providerTxnId").value(String.valueOf(txn)));

        assertThat(events.stream(EmailRequestedEvent.class).map(EmailRequestedEvent::message).map(EmailMessage::subject))
                .contains("Payment received for order " + code);
    }

    @Test
    void partialTransfersAddUp() throws Exception {
        String code = placeBankTransfer(1);
        webhook(payload(TXN.incrementAndGet(), code, 100000, "in", "0123456789"))
                .andExpect(jsonPath("$.message").value("Payment recorded as APPLIED"));
        mvc.perform(as(customerToken, get("/api/orders/{code}/payment", code)))
                .andExpect(jsonPath("$.data.paymentStatus").value("UNPAID"))
                .andExpect(jsonPath("$.data.paidAmount").value(100000))
                .andExpect(jsonPath("$.data.remainingAmount").value(130000))
                .andExpect(jsonPath("$.data.qrImageUrl").value(containsString("amount=130000")))
                .andExpect(jsonPath("$.data.expiresAt").value(notNullValue()));
        assertThat(expiryJob.expireOverdue(Instant.now())).isZero();
        mvc.perform(as(adminToken, patch("/api/admin/orders/{code}/items", code)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"orderItemId\":%d,\"quantity\":2}]}".formatted(orderItemId(code))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Items cannot be changed after a bank transfer was received for this order"));

        webhook(payload(TXN.incrementAndGet(), code, 150000, "in", "0123456789"));
        mvc.perform(as(customerToken, get("/api/orders/{code}/payment", code)))
                .andExpect(jsonPath("$.data.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.data.paidAmount").value(250000));
        mvc.perform(as(adminToken, get("/api/admin/payments")).param("q", code))
                .andExpect(jsonPath("$.data.content[0].note").value("Overpaid by 20.000 VND, refund the difference"));
    }

    @Test
    void partiallyPaidOrdersNeedTheShopToCancelAndRefund() throws Exception {
        String code = placeBankTransfer(1);
        webhook(payload(TXN.incrementAndGet(), code, 100000, "in", "0123456789"));
        mvc.perform(as(customerToken, get("/api/orders/{code}", code)))
                .andExpect(jsonPath("$.data.paidAmount").value(100000))
                .andExpect(jsonPath("$.data.cancellable").value(false));
        mvc.perform(as(customerToken, post("/api/orders/{code}/cancel", code)).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Order has received a partial payment, please contact the shop to cancel"));

        mvc.perform(as(adminToken, patch("/api/admin/orders/{code}/status", code)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CANCELLED\",\"note\":\"Customer asked to cancel\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.order.paymentStatus").value("UNPAID"))
                .andExpect(jsonPath("$.data.order.paidAmount").value(100000))
                .andExpect(jsonPath("$.data.order.history[-1].note").value("Partial payment of 100.000 VND was received, refund required"));
        mvc.perform(as(adminToken, patch("/api/admin/orders/{code}/payment", code)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"REFUNDED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.order.paymentStatus").value("REFUNDED"));
    }

    @Test
    void partiallyPaidOrdersExpireAndNeedRefund() throws Exception {
        String code = placeBankTransfer(1);
        webhook(payload(TXN.incrementAndGet(), code, 100000, "in", "0123456789"));
        assertThat(expiryJob.expireOverdue(Instant.now().plus(Duration.ofMinutes(31)))).isPositive();
        mvc.perform(as(customerToken, get("/api/orders/{code}", code)))
                .andExpect(jsonPath("$.data.status").value("CANCELLED"))
                .andExpect(jsonPath("$.data.paymentStatus").value("FAILED"))
                .andExpect(jsonPath("$.data.paidAmount").value(100000))
                .andExpect(jsonPath("$.data.history[-1].note").value("Partial payment of 100.000 VND was received, refund required"));
        mvc.perform(as(adminToken, patch("/api/admin/orders/{code}/payment", code)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"REFUNDED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.order.paymentStatus").value("REFUNDED"));
    }

    @Test
    void unmatchedTransferCanBeAssignedByAdmin() throws Exception {
        String code = placeBankTransfer(1);
        webhook(payload(TXN.incrementAndGet(), "chuyen tien mua ao", 230000, "out", "0123456789"))
                .andExpect(jsonPath("$.message").value("Ignored outgoing transfer"));
        webhook(payload(TXN.incrementAndGet(), code, 230000, "in", "9999999999"))
                .andExpect(jsonPath("$.message").value("Ignored transfer to another account"));
        webhook(payload(TXN.incrementAndGet(), "chuyen tien mua ao", 230000, "in", "0123456789"))
                .andExpect(jsonPath("$.message").value("Payment recorded without a matching order"));

        String list = mvc.perform(as(adminToken, get("/api/admin/payments")).param("result", "UNMATCHED")
                        .param("q", "mua ao"))
                .andExpect(jsonPath("$.data.content[0].note").value("No order code in transfer content"))
                .andReturn().getResponse().getContentAsString();
        Long paymentId = id(list, "$.data.content[0].id");

        mvc.perform(as(customerToken, post("/api/admin/payments/{id}/assign", paymentId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"orderCode\":\"" + code + "\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(as(adminToken, post("/api/admin/payments/{id}/assign", paymentId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"orderCode\":\"" + code.toLowerCase() + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.result").value("APPLIED"))
                .andExpect(jsonPath("$.data.orderCode").value(code));
        mvc.perform(as(adminToken, post("/api/admin/payments/{id}/assign", paymentId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"orderCode\":\"" + code + "\"}"))
                .andExpect(status().isConflict());
        mvc.perform(as(customerToken, get("/api/orders/{code}", code)))
                .andExpect(jsonPath("$.data.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.data.history[1].changedBy").value("ADMIN"));
    }

    @Test
    void smallShortfallWithinToleranceCountsAsPaid() throws Exception {
        String code = placeBankTransfer(1);
        webhook(payload(TXN.incrementAndGet(), code, 229500, "in", "0123456789"));
        mvc.perform(as(customerToken, get("/api/orders/{code}/payment", code)))
                .andExpect(jsonPath("$.data.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.data.paidAmount").value(229500));
        mvc.perform(as(adminToken, get("/api/admin/payments")).param("q", code))
                .andExpect(jsonPath("$.data.content[0].note").value("Underpaid by 500 VND, within tolerance, treated as paid"));
        mvc.perform(as(customerToken, get("/api/orders/{code}", code)))
                .andExpect(jsonPath("$.data.history[1].note")
                        .value("Bank transfer of 229.500 VND received, order is paid (short by 500 VND within tolerance)"));
    }

    @Test
    void adminAssignedPartialPaymentGetsOneLongerDeadlineAndAPublicLink() throws Exception {
        String code = placeBankTransfer(1);
        webhook(payload(TXN.incrementAndGet(), "chuyen khoan thieu ma", 100000, "in", "0123456789"));
        Long paymentId = id(mvc.perform(as(adminToken, get("/api/admin/payments")).param("result", "UNMATCHED")
                .param("q", "thieu ma")).andReturn().getResponse().getContentAsString(), "$.data.content[0].id");
        mvc.perform(as(adminToken, post("/api/admin/payments/{id}/assign", paymentId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"orderCode\":\"" + code + "\"}"))
                .andExpect(status().isOk());

        Instant deadline = Instant.parse(com.jayway.jsonpath.JsonPath.read(mvc.perform(as(customerToken,
                get("/api/orders/{code}/payment", code))).andReturn().getResponse().getContentAsString(), "$.data.expiresAt"));
        assertThat(deadline).isAfter(Instant.now().plusSeconds(23 * 3600));

        String body = events.stream(EmailRequestedEvent.class).map(EmailRequestedEvent::message)
                .filter(m -> m.subject().equals("Partial payment received for order " + code))
                .reduce((a, b) -> b).orElseThrow().body();
        assertThat(body).contains("Deadline: ");
        String token = body.substring(body.indexOf("/pay/") + 5).lines().findFirst().orElseThrow().trim();

        mvc.perform(get("/api/pay/{token}", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.orderCode").value(code))
                .andExpect(jsonPath("$.data.remainingAmount").value(130000))
                .andExpect(jsonPath("$.data.qrImageUrl").value(containsString("amount=130000")));
        mvc.perform(get("/api/pay/{token}", "not-a-real-token")).andExpect(status().isNotFound());

        webhook(payload(TXN.incrementAndGet(), code, 50000, "in", "0123456789"));
        mvc.perform(get("/api/pay/{token}", token))
                .andExpect(jsonPath("$.data.remainingAmount").value(80000))
                .andExpect(jsonPath("$.data.expiresAt").value(deadline.toString()));

        webhook(payload(TXN.incrementAndGet(), code, 80000, "in", "0123456789"));
        mvc.perform(get("/api/pay/{token}", token))
                .andExpect(jsonPath("$.data.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.data.qrImageUrl").value(nullValue()));
    }

    @Test
    void unpaidOrdersExpireAndLateTransfersNeedRefund() throws Exception {
        String code = placeBankTransfer(2);
        assertThat(stock()).isEqualTo(3);
        assertThat(expiryJob.expireOverdue(Instant.now())).isZero();
        assertThat(expiryJob.expireOverdue(Instant.now().plus(Duration.ofMinutes(31)))).isPositive();

        mvc.perform(as(customerToken, get("/api/orders/{code}", code)))
                .andExpect(jsonPath("$.data.status").value("CANCELLED"))
                .andExpect(jsonPath("$.data.paymentStatus").value("FAILED"))
                .andExpect(jsonPath("$.data.cancelReason").value(PaymentExpiryJob.EXPIRED_NOTE));
        assertThat(stock()).isEqualTo(5);

        webhook(payload(TXN.incrementAndGet(), code, 430000, "in", "0123456789"))
                .andExpect(jsonPath("$.message").value("Payment recorded as LATE"));
        mvc.perform(as(customerToken, get("/api/orders/{code}", code)))
                .andExpect(jsonPath("$.data.status").value("CANCELLED"))
                .andExpect(jsonPath("$.data.paymentStatus").value("PAID"));
        mvc.perform(as(adminToken, patch("/api/admin/orders/{code}/payment", code))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"REFUNDED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.order.paymentStatus").value("REFUNDED"));
    }

    private String placeBankTransfer(int quantity) throws Exception {
        return place("BANK_QR", quantity);
    }

    private String place(String method, int quantity) throws Exception {
        String json = mvc.perform(as(customerToken, post("/api/orders")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"modelId\":%d,\"quantity\":%d,\"addressId\":%d,\"paymentMethod\":\"%s\"}"
                                .formatted(modelId, quantity, addressId, method)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.data.code");
    }

    private long orderItemId(String code) throws Exception {
        return id(mvc.perform(as(customerToken, get("/api/orders/{code}", code)))
                .andReturn().getResponse().getContentAsString(), "$.data.items[0].id");
    }

    private int stock() throws Exception {
        String json = mvc.perform(as(adminToken, get("/api/admin/items/{id}", itemId)))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.data.models[0].quantity");
    }

    private ResultActions webhook(String body) throws Exception {
        return mvc.perform(post(WEBHOOK).header("Authorization", KEY).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static String payload(long id, String content, long amount, String type, String account) {
        return """
                {"id":%d,"gateway":"MBBank","transactionDate":"2026-12-08 10:15:00","accountNumber":"%s",
                 "code":null,"content":"%s","transferType":"%s","transferAmount":%d,"accumulated":5000000,
                 "subAccount":null,"referenceCode":"FT%d","description":"BankAPINotify %s"}
                """.formatted(id, account, content, type, amount, id, content);
    }
}
