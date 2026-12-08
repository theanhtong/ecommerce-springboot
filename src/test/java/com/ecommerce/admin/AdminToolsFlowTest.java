package com.ecommerce.admin;

import com.ecommerce.catalog.entity.Category;
import com.ecommerce.catalog.repository.CategoryRepository;
import com.ecommerce.notification.event.EmailRequestedEvent;
import com.ecommerce.notification.service.EmailMessage;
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
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@RecordApplicationEvents
class AdminToolsFlowTest {

    private static final String PASSWORD = "password123";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ApplicationEvents events;

    private String adminToken;
    private String customerEmail;
    private Long customerId;
    private String customerToken;
    private Long itemId;
    private Long blueS;
    private Long blackM;
    private String blueSku;
    private Long addressId;

    @BeforeEach
    void setUp() throws Exception {
        adminToken = login(createUser(Role.ADMIN));
        customerEmail = createUser(Role.CUSTOMER);
        customerId = userRepository.findByEmail(customerEmail).orElseThrow().getId();
        customerToken = login(customerEmail);

        Category category = new Category();
        category.setName("Admin tools test");
        category.setSlug("admin-tools-" + UUID.randomUUID());
        Long categoryId = categoryRepository.save(category).getId();

        String item = mvc.perform(as(adminToken, post("/api/admin/items")).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"categoryId":%d,"name":"Áo Admin Tools","status":"ACTIVE","models":[
                                  {"color":"Xanh","size":"S","price":150000,"quantity":5,"images":["/xs.jpg"]},
                                  {"color":"Đen","size":"M","price":200000,"quantity":3,"images":["/dm.jpg"]}
                                ]}
                                """.formatted(categoryId)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        itemId = id(item, "$.data.id");
        blueS = id(item, "$.data.models[0].id");
        blackM = id(item, "$.data.models[1].id");
        blueSku = JsonPath.read(item, "$.data.models[0].sku");

        addressId = id(mvc.perform(as(customerToken, post("/api/addresses")).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"recipientName":"Nguyễn Văn A","recipientPhone":"0912345678",
                                 "province":"TP. Hồ Chí Minh","ward":"Phường Bến Nghé","streetAddress":"12 Lê Lợi"}
                                """))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.data.id");
    }

    @Test
    void adminEndpointsRequireAdminRole() throws Exception {
        mvc.perform(as(customerToken, get("/api/admin/customers"))).andExpect(status().isForbidden());
        mvc.perform(as(customerToken, get("/api/admin/stats/overview"))).andExpect(status().isForbidden());
        mvc.perform(as(customerToken, get("/api/admin/items/{id}/stock-movements", itemId))).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/customers")).andExpect(status().isUnauthorized());
    }

    @Test
    void adminListsCustomersWithOrderStats() throws Exception {
        String code = placeOrder(blueS, 2);
        adminStatus(code, "CONFIRMED");
        adminStatus(code, "SHIPPING");
        adminStatus(code, "DELIVERED");
        placeOrder(blackM, 1);

        mvc.perform(as(adminToken, get("/api/admin/customers")).param("q", customerEmail))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.content[0].id").value(customerId))
                .andExpect(jsonPath("$.data.content[0].orderCount").value(2))
                .andExpect(jsonPath("$.data.content[0].deliveredSpent").value(330000))
                .andExpect(jsonPath("$.data.content[0].locked").value(false))
                .andExpect(jsonPath("$.data.content[0].emailVerified").value(false));

        mvc.perform(as(adminToken, get("/api/admin/customers/{id}", customerId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.customer.email").value(customerEmail))
                .andExpect(jsonPath("$.data.addressCount").value(1))
                .andExpect(jsonPath("$.data.recentOrders", hasSize(2)));

        Long adminId = userRepository.findAll().stream().filter(u -> u.getRole() == Role.ADMIN)
                .findFirst().orElseThrow().getId();
        mvc.perform(as(adminToken, get("/api/admin/customers/{id}", adminId))).andExpect(status().isNotFound());
    }

    @Test
    void lockingCustomerRevokesSessionsAndBlocksLogin() throws Exception {
        mvc.perform(as(adminToken, patch("/api/admin/customers/{id}/lock", customerId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"locked\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Customer locked"))
                .andExpect(jsonPath("$.data.locked").value(true));

        mvc.perform(as(customerToken, get("/api/auth/me"))).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(customerEmail, PASSWORD)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Account is locked, please contact the shop"));
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"wrong-password\"}".formatted(customerEmail)))
                .andExpect(status().isUnauthorized());
        mvc.perform(as(adminToken, get("/api/admin/customers")).param("q", customerEmail).param("locked", "true"))
                .andExpect(jsonPath("$.data.content", hasSize(1)));

        mvc.perform(as(adminToken, patch("/api/admin/customers/{id}/lock", customerId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"locked\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.locked").value(false));
        login(customerEmail);
    }

    @Test
    void stockHistoryListsMovementsNewestFirst() throws Exception {
        String code = placeOrder(blueS, 2);
        adminStatus(code, "CANCELLED");

        mvc.perform(as(adminToken, get("/api/admin/items/{id}/stock-movements", itemId)).param("modelId", blueS.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[*].reason", contains("ORDER_CANCELLED", "ORDER_PLACED", "ADMIN_ADJUST")))
                .andExpect(jsonPath("$.data.content[*].change", contains(2, -2, 5)))
                .andExpect(jsonPath("$.data.content[0].orderCode").value(code))
                .andExpect(jsonPath("$.data.content[0].sku").value(blueSku));
        mvc.perform(as(adminToken, get("/api/admin/items/{id}/stock-movements", itemId)).param("reason", "ADMIN_ADJUST"))
                .andExpect(jsonPath("$.data.totalElements").value(2));
        mvc.perform(as(adminToken, get("/api/admin/items/{id}/stock-movements", 0))).andExpect(status().isNotFound());
    }

    @Test
    void statsReflectNewAndDeliveredOrders() throws Exception {
        String today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).toString();
        String before = overview(today);
        long orders = ((Number) JsonPath.read(before, "$.data.totalOrders")).longValue();
        long revenue = ((Number) JsonPath.read(before, "$.data.deliveredRevenue")).longValue();

        String code = placeOrder(blueS, 2);
        adminStatus(code, "CONFIRMED");
        adminStatus(code, "SHIPPING");
        adminStatus(code, "DELIVERED");

        String after = overview(today);
        assertThat(((Number) JsonPath.read(after, "$.data.totalOrders")).longValue()).isEqualTo(orders + 1);
        assertThat(((Number) JsonPath.read(after, "$.data.deliveredRevenue")).longValue()).isEqualTo(revenue + 330000);
        assertThat((List<?>) JsonPath.read(after, "$.data.daily")).hasSize(1);

        mvc.perform(as(adminToken, get("/api/admin/stats/top-items")).param("from", today).param("to", today).param("limit", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].itemId", hasItem(itemId.intValue())));
        mvc.perform(as(adminToken, get("/api/admin/stats/low-stock")).param("threshold", "3").param("limit", "200"))
                .andExpect(jsonPath("$.data[*].modelId", hasItem(blueS.intValue())))
                .andExpect(jsonPath("$.data[*].modelId", hasItem(blackM.intValue())));
        mvc.perform(as(adminToken, get("/api/admin/stats/overview")).param("from", "2026-12-08").param("to", "2026-01-01"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminEditsOrderItemsAndAdjustsStock() throws Exception {
        String code = placeBuyNowWithCart();
        String order = mvc.perform(as(adminToken, get("/api/admin/orders/{code}", code)))
                .andReturn().getResponse().getContentAsString();
        Long blueLine = id(order, "$.data.order.items[?(@.modelId == %d)].id".formatted(blueS), true);
        Long blackLine = id(order, "$.data.order.items[?(@.modelId == %d)].id".formatted(blackM), true);
        assertThat(stock()).containsExactly(3, 2);

        editItems(code, "{\"items\":[{\"orderItemId\":%d,\"quantity\":4},{\"orderItemId\":%d,\"quantity\":0}],\"note\":\"Customer called\"}"
                .formatted(blueLine, blackLine))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Order items updated"))
                .andExpect(jsonPath("$.data.order.items", hasSize(1)))
                .andExpect(jsonPath("$.data.order.items[0].quantity").value(4))
                .andExpect(jsonPath("$.data.order.subtotal").value(600000))
                .andExpect(jsonPath("$.data.order.total").value(630000))
                .andExpect(jsonPath("$.data.order.history[1].note", containsString("x2 -> x4")))
                .andExpect(jsonPath("$.data.order.history[1].note", containsString("removed")))
                .andExpect(jsonPath("$.data.order.history[1].note", containsString("Customer called")));
        assertThat(stock()).containsExactly(1, 3);

        editItems(code, "{\"items\":[{\"orderItemId\":%d,\"quantity\":0}]}".formatted(blueLine))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("An order must keep at least one item, cancel the order instead"));
        editItems(code, "{\"items\":[{\"orderItemId\":%d,\"quantity\":10}]}".formatted(blueLine))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("Insufficient stock")));
        editItems(code, "{\"items\":[{\"orderItemId\":%d,\"quantity\":4}]}".formatted(blueLine))
                .andExpect(status().isBadRequest());
        editItems(code, "{\"items\":[{\"orderItemId\":999999999,\"quantity\":1}]}")
                .andExpect(status().isNotFound());
        assertThat(stock()).containsExactly(1, 3);

        adminStatus(code, "CONFIRMED");
        adminStatus(code, "SHIPPING");
        editItems(code, "{\"items\":[{\"orderItemId\":%d,\"quantity\":1}]}".formatted(blueLine))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("Only PENDING or CONFIRMED")));
    }

    @Test
    void adminChangesOrderAddressWithoutTouchingAddressBook() throws Exception {
        String code = placeOrder(blueS, 1);
        String json = """
                {"address":{"recipientName":"Trần Thị B","recipientPhone":"+84987654321",
                 "province":"Hà Nội","ward":"Phường Hàng Bạc","streetAddress":"5 Hàng Bạc"},"note":"Moved"}
                """;
        mvc.perform(as(adminToken, put("/api/admin/orders/{code}/address", code))
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.order.address.recipientName").value("Trần Thị B"))
                .andExpect(jsonPath("$.data.order.address.recipientPhone").value("0987654321"))
                .andExpect(jsonPath("$.data.order.history[1].note", containsString("12 Lê Lợi")))
                .andExpect(jsonPath("$.data.order.history[1].note", containsString("5 Hàng Bạc")));

        mvc.perform(as(customerToken, get("/api/addresses")))
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].id").value(addressId))
                .andExpect(jsonPath("$.data[0].streetAddress").value("12 Lê Lợi"));
        mvc.perform(as(customerToken, get("/api/orders/{code}", code)))
                .andExpect(jsonPath("$.data.address.recipientName").value("Trần Thị B"));

        mvc.perform(as(adminToken, put("/api/admin/orders/{code}/address", code))
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("New address is the same as the current one"));
        mvc.perform(as(adminToken, put("/api/admin/orders/{code}/address", code))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"address\":{\"recipientName\":\"X\"}}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void orderEmailsArePublishedOnPlacementAndStatusChange() throws Exception {
        String code = placeOrder(blueS, 2);
        adminStatus(code, "CONFIRMED");

        List<EmailMessage> mails = events.stream(EmailRequestedEvent.class).map(EmailRequestedEvent::message)
                .filter(m -> m.to().equals(customerEmail)).toList();
        assertThat(mails).extracting(EmailMessage::subject)
                .containsExactly("Order " + code + " has been placed", "Order " + code + " is now CONFIRMED");
        assertThat(mails.getFirst().body()).contains("Total: 330.000 VND").contains("12 Lê Lợi").contains("/orders/" + code);
        assertThat(mails.getLast().body()).contains("has been confirmed");
    }

    private String placeBuyNowWithCart() throws Exception {
        Long s = addToCart(blueS, 2);
        Long m = addToCart(blackM, 1);
        String body = mvc.perform(as(customerToken, post("/api/orders")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cartItemIds\":[%d,%d],\"addressId\":%d,\"paymentMethod\":\"COD\"}".formatted(s, m, addressId)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.code");
    }

    private Long addToCart(Long modelId, int quantity) throws Exception {
        String body = mvc.perform(as(customerToken, post("/api/cart/items")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"modelId\":%d,\"quantity\":%d}".formatted(modelId, quantity)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return id(body, "$.data.items[?(@.modelId == %d)].id".formatted(modelId), true);
    }

    private String placeOrder(Long modelId, int quantity) throws Exception {
        String body = mvc.perform(as(customerToken, post("/api/orders")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"modelId\":%d,\"quantity\":%d,\"addressId\":%d,\"paymentMethod\":\"COD\"}"
                                .formatted(modelId, quantity, addressId)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.code");
    }

    private void adminStatus(String code, String status) throws Exception {
        mvc.perform(as(adminToken, patch("/api/admin/orders/{code}/status", code))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"%s\"}".formatted(status)))
                .andExpect(status().isOk());
    }

    private ResultActions editItems(String code, String json) throws Exception {
        return mvc.perform(as(adminToken, patch("/api/admin/orders/{code}/items", code))
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String overview(String day) throws Exception {
        return mvc.perform(as(adminToken, get("/api/admin/stats/overview")).param("from", day).param("to", day))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    private List<Integer> stock() throws Exception {
        String body = mvc.perform(as(adminToken, get("/api/admin/items/{id}", itemId)))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.models[*].quantity");
    }

    private String createUser(Role role) {
        String email = role.name().toLowerCase() + "-" + UUID.randomUUID() + "@test.local";
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(PASSWORD));
        user.setFullName("Test " + role.name());
        user.setRole(role);
        userRepository.save(user);
        return email;
    }

    private String login(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, PASSWORD)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.accessToken");
    }

    private static Long id(String json, String path) {
        return ((Number) JsonPath.read(json, path)).longValue();
    }

    private static Long id(String json, String filterPath, boolean first) {
        List<Number> ids = JsonPath.read(json, filterPath);
        return ids.getFirst().longValue();
    }

    private static <T extends AbstractMockHttpServletRequestBuilder<?>> T as(String token, T builder) {
        builder.header("Authorization", "Bearer " + token);
        return builder;
    }
}
