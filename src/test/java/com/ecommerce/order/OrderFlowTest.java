package com.ecommerce.order;

import com.ecommerce.catalog.entity.Category;
import com.ecommerce.catalog.repository.CategoryRepository;
import com.ecommerce.user.entity.Role;
import com.ecommerce.user.entity.User;
import com.ecommerce.user.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class OrderFlowTest {

    private static final String PASSWORD = "password123";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String adminToken;
    private String customerToken;
    private Long itemId;
    private Long blueS;
    private Long blackM;
    private Long whiteL;
    private Long addressId;

    @BeforeEach
    void setUp() throws Exception {
        adminToken = loginAs(Role.ADMIN);
        customerToken = loginAs(Role.CUSTOMER);

        Category category = new Category();
        category.setName("Order test");
        category.setSlug("order-test-" + UUID.randomUUID());
        Long categoryId = categoryRepository.save(category).getId();

        String item = mvc.perform(as(adminToken, post("/api/admin/items")).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"categoryId":%d,"name":"Áo Order Test","status":"ACTIVE","models":[
                                  {"color":"Xanh","size":"S","price":150000,"quantity":5,"images":["/xs.jpg"]},
                                  {"color":"Đen","size":"M","price":155000,"quantity":3,"images":["/dm.jpg"]},
                                  {"color":"Trắng","size":"L","price":100000,"quantity":0,"images":["/tl.jpg"]}
                                ]}
                                """.formatted(categoryId)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        itemId = id(item, "$.data.id");
        blueS = id(item, "$.data.models[0].id");
        blackM = id(item, "$.data.models[1].id");
        whiteL = id(item, "$.data.models[2].id");

        addressId = id(mvc.perform(as(customerToken, post("/api/addresses")).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"recipientName":"Nguyễn Văn A","recipientPhone":"0912345678",
                                 "province":"TP. Hồ Chí Minh","ward":"Phường Bến Nghé","streetAddress":"12 Lê Lợi"}
                                """))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.data.id");
    }

    @Test
    void ordersRequireTheRightRole() throws Exception {
        mvc.perform(get("/api/orders")).andExpect(status().isUnauthorized());
        mvc.perform(as(adminToken, get("/api/orders"))).andExpect(status().isForbidden());
        mvc.perform(as(customerToken, get("/api/admin/orders"))).andExpect(status().isForbidden());
    }

    @Test
    void previewComputesTotalsWithoutTouchingStock() throws Exception {
        Long s = addToCart(blueS, 2);
        Long m = addToCart(blackM, 1);

        mvc.perform(as(customerToken, post("/api/orders/preview")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cartItemIds\":[%d,%d]}".formatted(s, m)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.subtotal").value(455000))
                .andExpect(jsonPath("$.data.shippingFee").value(30000))
                .andExpect(jsonPath("$.data.total").value(485000))
                .andExpect(jsonPath("$.data.canPlaceOrder").value(true));

        adjustStock(blackM, -3);
        mvc.perform(as(customerToken, post("/api/orders/preview")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cartItemIds\":[%d,%d]}".formatted(s, m)))
                .andExpect(jsonPath("$.data.canPlaceOrder").value(false))
                .andExpect(jsonPath("$.data.lines[1].problem").value("Out of stock"));

        assertThat(stock()).containsExactly(5, 0, 0);
    }

    @Test
    void placeFromCartDeductsStockSnapshotsAndRemovesOnlyPurchasedLines() throws Exception {
        Long s = addToCart(blueS, 2);
        Long m = addToCart(blackM, 1);

        String body = place("{\"cartItemIds\":[%d],\"addressId\":%d,\"paymentMethod\":\"COD\",\"note\":\" Giao giờ hành chính \"}"
                .formatted(s, addressId))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message").value("Order placed successfully"))
                .andExpect(jsonPath("$.data.code", matchesPattern("DH\\d{6}[A-Z2-9]{6}")))
                .andExpect(jsonPath("$.data.status").value("PENDING"))
                .andExpect(jsonPath("$.data.paymentMethod").value("COD"))
                .andExpect(jsonPath("$.data.paymentStatus").value("UNPAID"))
                .andExpect(jsonPath("$.data.subtotal").value(300000))
                .andExpect(jsonPath("$.data.shippingFee").value(30000))
                .andExpect(jsonPath("$.data.total").value(330000))
                .andExpect(jsonPath("$.data.note").value("Giao giờ hành chính"))
                .andExpect(jsonPath("$.data.cancellable").value(true))
                .andExpect(jsonPath("$.data.address.fullAddress").value("12 Lê Lợi, Phường Bến Nghé, TP. Hồ Chí Minh"))
                .andExpect(jsonPath("$.data.items", hasSize(1)))
                .andExpect(jsonPath("$.data.items[0].sku").value("I" + itemId + "-XANH-S"))
                .andExpect(jsonPath("$.data.items[0].itemName").value("Áo Order Test"))
                .andExpect(jsonPath("$.data.items[0].imageUrl").value("/xs.jpg"))
                .andExpect(jsonPath("$.data.items[0].lineTotal").value(300000))
                .andExpect(jsonPath("$.data.history[*].toStatus", contains("PENDING")))
                .andReturn().getResponse().getContentAsString();
        String code = JsonPath.read(body, "$.data.code");

        assertThat(stock()).containsExactly(3, 3, 0);
        mvc.perform(as(customerToken, get("/api/cart")))
                .andExpect(jsonPath("$.data.items[*].id", contains(m.intValue())));

        changePrice(blueS, 999000);
        mvc.perform(as(customerToken, get("/api/orders/{code}", code.toLowerCase())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].unitPrice").value(150000))
                .andExpect(jsonPath("$.data.total").value(330000));
    }

    @Test
    void buyNowDoesNotTouchCart() throws Exception {
        Long s = addToCart(blueS, 1);
        place("{\"modelId\":%d,\"quantity\":2,\"addressId\":%d,\"paymentMethod\":\"COD\"}".formatted(blackM, addressId))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.total").value(2 * 155000 + 30000));
        assertThat(stock()).containsExactly(5, 1, 0);
        mvc.perform(as(customerToken, get("/api/cart")))
                .andExpect(jsonPath("$.data.items[*].id", contains(s.intValue())));
    }

    @Test
    void invalidRequestsAreRejected() throws Exception {
        Long s = addToCart(blueS, 1);
        place("{\"cartItemIds\":[%d],\"addressId\":%d,\"paymentMethod\":\"BANK_QR\"}".formatted(s, addressId))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Payment method BANK_QR is not supported yet, please choose COD"));
        place("{\"cartItemIds\":[%d],\"paymentMethod\":\"COD\"}".formatted(s))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Address is required"));
        place("{\"cartItemIds\":[%d],\"modelId\":%d,\"quantity\":1,\"addressId\":%d,\"paymentMethod\":\"COD\"}"
                .formatted(s, blueS, addressId))
                .andExpect(status().isBadRequest());
        place("{\"addressId\":%d,\"paymentMethod\":\"COD\"}".formatted(addressId))
                .andExpect(status().isBadRequest());
        place("{\"modelId\":%d,\"addressId\":%d,\"paymentMethod\":\"COD\"}".formatted(blueS, addressId))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Quantity is required when buying now"));
        place("{\"cartItemIds\":[999999999],\"addressId\":%d,\"paymentMethod\":\"COD\"}".formatted(addressId))
                .andExpect(status().isNotFound());

        String other = loginAs(Role.CUSTOMER);
        mvc.perform(as(other, post("/api/orders")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"modelId\":%d,\"quantity\":1,\"addressId\":%d,\"paymentMethod\":\"COD\"}"
                                .formatted(blueS, addressId)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Address not found"));
        mvc.perform(as(other, post("/api/orders")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cartItemIds\":[%d],\"addressId\":%d,\"paymentMethod\":\"COD\"}"
                                .formatted(s, addressId)))
                .andExpect(status().isNotFound());
        assertThat(stock()).containsExactly(5, 3, 0);
    }

    @Test
    void stockProblemsBlockTheWholeOrder() throws Exception {
        Long s = addToCart(blueS, 2);
        Long m = addToCart(blackM, 3);
        adjustStock(blackM, -1);

        place("{\"cartItemIds\":[%d,%d],\"addressId\":%d,\"paymentMethod\":\"COD\"}".formatted(s, m, addressId))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Áo Order Test (Đen / M): Only 2 left in stock"));
        place("{\"modelId\":%d,\"quantity\":1,\"addressId\":%d,\"paymentMethod\":\"COD\"}".formatted(whiteL, addressId))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Áo Order Test (Trắng / L): Out of stock"));

        assertThat(stock()).containsExactly(5, 2, 0);
        mvc.perform(as(customerToken, get("/api/cart"))).andExpect(jsonPath("$.data.items", hasSize(2)));
        mvc.perform(as(customerToken, get("/api/orders"))).andExpect(jsonPath("$.data.totalElements").value(0));
    }

    @Test
    void customerCanCancelOnlyPendingOrdersAndStockIsRestored() throws Exception {
        String code = placeBuyNow(blueS, 3);
        assertThat(stock()).containsExactly(2, 3, 0);

        mvc.perform(as(customerToken, post("/api/orders/{code}/cancel", code)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Đặt nhầm size\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Order cancelled"))
                .andExpect(jsonPath("$.data.status").value("CANCELLED"))
                .andExpect(jsonPath("$.data.cancelReason").value("Đặt nhầm size"))
                .andExpect(jsonPath("$.data.cancellable").value(false))
                .andExpect(jsonPath("$.data.history[*].toStatus", contains("PENDING", "CANCELLED")));
        assertThat(stock()).containsExactly(5, 3, 0);

        mvc.perform(as(customerToken, post("/api/orders/{code}/cancel", code)))
                .andExpect(status().isConflict());

        String confirmed = placeBuyNow(blackM, 1);
        adminStatus(confirmed, "CONFIRMED").andExpect(status().isOk());
        mvc.perform(as(customerToken, post("/api/orders/{code}/cancel", confirmed)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Order can only be cancelled while it is pending, please contact the shop"));
    }

    @Test
    void adminMovesOrderThroughTheFlow() throws Exception {
        String code = placeBuyNow(blueS, 2);

        adminStatus(code, "SHIPPING")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Cannot change order status from PENDING to SHIPPING"));
        adminStatus(code, "CONFIRMED")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.allowedNextStatuses", contains("CANCELLED", "SHIPPING")));
        adminStatus(code, "SHIPPING").andExpect(status().isOk());
        adminStatus(code, "DELIVERED")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.order.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.data.order.paidAt").isNotEmpty());
        assertThat(stock()).containsExactly(3, 3, 0);

        adminStatus(code, "RETURNED")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.allowedNextStatuses", hasSize(0)))
                .andExpect(jsonPath("$.data.order.history[*].toStatus",
                        contains("PENDING", "CONFIRMED", "SHIPPING", "DELIVERED", "RETURNED")))
                .andExpect(jsonPath("$.data.order.history[1].changedBy").value("ADMIN"));
        assertThat(stock()).containsExactly(5, 3, 0);
        adminStatus(code, "PENDING").andExpect(status().isConflict());

        String cancelled = placeBuyNow(blackM, 2);
        adminStatus(cancelled, "CONFIRMED");
        mvc.perform(as(adminToken, patch("/api/admin/orders/{code}/status", cancelled))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CANCELLED\",\"note\":\"Customer unreachable\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.order.cancelReason").value("Customer unreachable"));
        assertThat(stock()).containsExactly(5, 3, 0);
    }

    @Test
    void adminMarksRefundOnlyForPaidReturnedOrCancelledOrders() throws Exception {
        String code = placeBuyNow(blueS, 1);
        refund(code, "REFUNDED", null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Only returned or cancelled orders can be refunded"));

        adminStatus(code, "CONFIRMED");
        adminStatus(code, "SHIPPING");
        adminStatus(code, "RETURNED");
        refund(code, "REFUNDED", null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Only paid orders can be refunded, current payment status is UNPAID"));

        String delivered = placeBuyNow(blackM, 1);
        adminStatus(delivered, "CONFIRMED");
        adminStatus(delivered, "SHIPPING");
        adminStatus(delivered, "DELIVERED");
        adminStatus(delivered, "RETURNED");
        refund(delivered, "PAID", null).andExpect(status().isBadRequest());
        refund(delivered, "REFUNDED", "Bank transfer 155k on 10/12")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Payment status updated"))
                .andExpect(jsonPath("$.data.order.status").value("RETURNED"))
                .andExpect(jsonPath("$.data.order.paymentStatus").value("REFUNDED"))
                .andExpect(jsonPath("$.data.order.history[5].fromStatus").value("RETURNED"))
                .andExpect(jsonPath("$.data.order.history[5].toStatus").value("RETURNED"))
                .andExpect(jsonPath("$.data.order.history[5].note").value("Payment refunded: Bank transfer 155k on 10/12"));
        refund(delivered, "REFUNDED", null).andExpect(status().isConflict());

        mvc.perform(as(customerToken, patch("/api/admin/orders/{code}/payment", delivered))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"REFUNDED\"}"))
                .andExpect(status().isForbidden());
    }

    private ResultActions refund(String code, String status, String note) throws Exception {
        String body = note == null ? "{\"status\":\"%s\"}".formatted(status)
                : "{\"status\":\"%s\",\"note\":\"%s\"}".formatted(status, note);
        return mvc.perform(as(adminToken, patch("/api/admin/orders/{code}/payment", code))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void listsAreScopedAndFilterable() throws Exception {
        String first = placeBuyNow(blueS, 1);
        String second = placeBuyNow(blackM, 1);
        adminStatus(second, "CONFIRMED");

        mvc.perform(as(customerToken, get("/api/orders")))
                .andExpect(jsonPath("$.data.content[*].code", contains(second, first)))
                .andExpect(jsonPath("$.data.content[0].firstItemName").value("Áo Order Test"))
                .andExpect(jsonPath("$.data.content[0].totalQuantity").value(1));
        mvc.perform(as(customerToken, get("/api/orders")).param("status", "CONFIRMED"))
                .andExpect(jsonPath("$.data.content[*].code", contains(second)));

        String other = loginAs(Role.CUSTOMER);
        mvc.perform(as(other, get("/api/orders"))).andExpect(jsonPath("$.data.totalElements").value(0));
        mvc.perform(as(other, get("/api/orders/{code}", first))).andExpect(status().isNotFound());

        mvc.perform(as(adminToken, get("/api/admin/orders")).param("q", first))
                .andExpect(jsonPath("$.data.content[*].code", contains(first)))
                .andExpect(jsonPath("$.data.content[0].recipientPhone").value("0912345678"));
        mvc.perform(as(adminToken, get("/api/admin/orders")).param("q", "0912345678").param("status", "CONFIRMED"))
                .andExpect(jsonPath("$.data.content[*].code", contains(second)));
        mvc.perform(as(adminToken, get("/api/admin/orders/{code}", first)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.order.code").value(first))
                .andExpect(jsonPath("$.data.allowedNextStatuses", contains("CANCELLED", "CONFIRMED")));
    }

    private ResultActions place(String json) throws Exception {
        return mvc.perform(as(customerToken, post("/api/orders")).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String placeBuyNow(Long modelId, int quantity) throws Exception {
        String body = place("{\"modelId\":%d,\"quantity\":%d,\"addressId\":%d,\"paymentMethod\":\"COD\"}"
                .formatted(modelId, quantity, addressId))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.code");
    }

    private ResultActions adminStatus(String code, String status) throws Exception {
        return mvc.perform(as(adminToken, patch("/api/admin/orders/{code}/status", code))
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"%s\"}".formatted(status)));
    }

    private Long addToCart(Long modelId, int quantity) throws Exception {
        String body = mvc.perform(as(customerToken, post("/api/cart/items")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"modelId\":%d,\"quantity\":%d}".formatted(modelId, quantity)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        List<Integer> ids = JsonPath.read(body, "$.data.items[?(@.modelId == %d)].id".formatted(modelId));
        return ids.getFirst().longValue();
    }

    private void adjustStock(Long modelId, int change) throws Exception {
        mvc.perform(as(adminToken, post("/api/admin/items/{id}/models/{m}/stock", itemId, modelId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"change\":%d}".formatted(change)))
                .andExpect(status().isOk());
    }

    private void changePrice(Long modelId, long price) throws Exception {
        mvc.perform(as(adminToken, put("/api/admin/items/{id}/models/{m}", itemId, modelId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"price\":%d,\"sortOrder\":0,\"status\":\"ACTIVE\",\"images\":[\"/xs.jpg\"]}".formatted(price)))
                .andExpect(status().isOk());
    }

    private List<Integer> stock() throws Exception {
        String body = mvc.perform(as(adminToken, get("/api/admin/items/{id}", itemId)))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.models[*].quantity");
    }

    private String loginAs(Role role) throws Exception {
        String email = role.name().toLowerCase() + "-" + UUID.randomUUID() + "@test.local";
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(PASSWORD));
        user.setFullName("Test " + role.name());
        user.setRole(role);
        userRepository.save(user);
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, PASSWORD)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.accessToken");
    }

    private static Long id(String json, String path) {
        return ((Number) JsonPath.read(json, path)).longValue();
    }

    private static <T extends AbstractMockHttpServletRequestBuilder<?>> T as(String token, T builder) {
        builder.header("Authorization", "Bearer " + token);
        return builder;
    }
}
