package com.ecommerce.address;

import com.ecommerce.address.entity.Address;
import com.ecommerce.address.repository.AddressRepository;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.PaymentMethod;
import com.ecommerce.order.repository.OrderRepository;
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

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AddressFlowTest {

    private static final String PASSWORD = "password123";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AddressRepository addressRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String token;
    private Long userId;

    @BeforeEach
    void setUp() throws Exception {
        token = loginAs(Role.CUSTOMER);
    }

    @Test
    void addressesRequireCustomerLogin() throws Exception {
        mvc.perform(get("/api/addresses")).andExpect(status().isUnauthorized());
        mvc.perform(as(loginAs(Role.ADMIN), get("/api/addresses"))).andExpect(status().isForbidden());
    }

    @Test
    void firstAddressBecomesDefaultAndPhoneIsNormalized() throws Exception {
        create("Nguyễn Văn A", "+84912345678", false)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message").value("Address created"))
                .andExpect(jsonPath("$.data.isDefault").value(true))
                .andExpect(jsonPath("$.data.recipientPhone").value("0912345678"))
                .andExpect(jsonPath("$.data.fullAddress").value("12 Lê Lợi, Phường Bến Nghé, TP. Hồ Chí Minh"));

        create("Trần Thị B", "0381234567", false)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.isDefault").value(false));

        mvc.perform(as(token, get("/api/addresses")))
                .andExpect(jsonPath("$.data[*].recipientName", contains("Nguyễn Văn A", "Trần Thị B")));
    }

    @Test
    void validationRejectsBadInput() throws Exception {
        create("A", "12345", false)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("recipientPhone"));
        mvc.perform(as(token, post("/api/addresses")).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors", hasSize(5)));
    }

    @Test
    void onlyOneDefaultAtATime() throws Exception {
        Long first = idOf(create("A", "0912345678", false));
        Long second = idOf(create("B", "0912345679", true));

        mvc.perform(as(token, get("/api/addresses")))
                .andExpect(jsonPath("$.data[*].id", contains(second.intValue(), first.intValue())))
                .andExpect(jsonPath("$.data[*].isDefault", contains(true, false)));

        mvc.perform(as(token, patch("/api/addresses/{id}/default", first)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isDefault").value(true));
        mvc.perform(as(token, get("/api/addresses")))
                .andExpect(jsonPath("$.data[*].id", contains(first.intValue(), second.intValue())))
                .andExpect(jsonPath("$.data[*].isDefault", contains(true, false)));
    }

    @Test
    void deletingDefaultPromotesNewestRemaining() throws Exception {
        Long first = idOf(create("A", "0912345678", false));
        idOf(create("B", "0912345679", false));
        Long third = idOf(create("C", "0912345670", false));

        mvc.perform(as(token, delete("/api/addresses/{id}", first)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Address deleted"));

        mvc.perform(as(token, get("/api/addresses")))
                .andExpect(jsonPath("$.data", hasSize(2)))
                .andExpect(jsonPath("$.data[0].id").value(third.intValue()))
                .andExpect(jsonPath("$.data[0].isDefault").value(true));
        mvc.perform(as(token, get("/api/addresses/{id}", first))).andExpect(status().isNotFound());
        assertThat(addressRepository.findById(first)).get().extracting(Address::getDeletedAt).isNotNull();
    }

    @Test
    void updateInPlaceWhenNotUsedByOrders() throws Exception {
        Long id = idOf(create("A", "0912345678", false));

        mvc.perform(as(token, put("/api/addresses/{id}", id)).contentType(MediaType.APPLICATION_JSON)
                        .content(body("A Updated", "0987654321", null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(id.intValue()))
                .andExpect(jsonPath("$.data.recipientName").value("A Updated"))
                .andExpect(jsonPath("$.data.isDefault").value(true));
    }

    @Test
    void updateCreatesNewVersionWhenUsedByOrder() throws Exception {
        Long id = idOf(create("A", "0912345678", false));
        placeOrderWith(id);

        String response = mvc.perform(as(token, put("/api/addresses/{id}", id))
                        .contentType(MediaType.APPLICATION_JSON).content(body("A Moved", "0912345678", null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.recipientName").value("A Moved"))
                .andExpect(jsonPath("$.data.isDefault").value(true))
                .andReturn().getResponse().getContentAsString();
        Long newId = ((Number) JsonPath.read(response, "$.data.id")).longValue();

        assertThat(newId).isNotEqualTo(id);
        Address old = addressRepository.findById(id).orElseThrow();
        assertThat(old.getRecipientName()).isEqualTo("A");
        assertThat(old.getDeletedAt()).isNotNull();
        mvc.perform(as(token, get("/api/addresses")))
                .andExpect(jsonPath("$.data[*].id", contains(newId.intValue())));
    }

    @Test
    void limitAndOwnership() throws Exception {
        Long id = null;
        for (int i = 0; i < 10; i++) {
            id = idOf(create("A" + i, "0912345678", false));
        }
        create("Eleventh", "0912345678", false)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("You can save at most 10 addresses"));

        String other = loginAs(Role.CUSTOMER);
        mvc.perform(as(other, get("/api/addresses/{id}", id))).andExpect(status().isNotFound());
        mvc.perform(as(other, put("/api/addresses/{id}", id)).contentType(MediaType.APPLICATION_JSON)
                .content(body("X", "0912345678", null))).andExpect(status().isNotFound());
        mvc.perform(as(other, delete("/api/addresses/{id}", id))).andExpect(status().isNotFound());
        mvc.perform(as(other, patch("/api/addresses/{id}/default", id))).andExpect(status().isNotFound());
    }

    private void placeOrderWith(Long addressId) {
        Order order = new Order();
        order.setCode("T" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase());
        order.setUser(userRepository.getReferenceById(userId));
        order.setAddress(addressRepository.getReferenceById(addressId));
        order.setPaymentMethod(PaymentMethod.COD);
        order.setSubtotal(100000L);
        order.setShippingFee(30000L);
        order.setTotal(130000L);
        orderRepository.saveAndFlush(order);
    }

    private ResultActions create(String name, String phone, boolean isDefault) throws Exception {
        return mvc.perform(as(token, post("/api/addresses")).contentType(MediaType.APPLICATION_JSON)
                .content(body(name, phone, isDefault)));
    }

    private static String body(String name, String phone, Boolean isDefault) {
        return """
                {"recipientName":"%s","recipientPhone":"%s","province":"TP. Hồ Chí Minh",
                 "ward":"Phường Bến Nghé","streetAddress":"12 Lê Lợi","isDefault":%s}
                """.formatted(name, phone, isDefault);
    }

    private static Long idOf(ResultActions result) throws Exception {
        String json = result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(json, "$.data.id")).longValue();
    }

    private String loginAs(Role role) throws Exception {
        String email = role.name().toLowerCase() + "-" + UUID.randomUUID() + "@test.local";
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(PASSWORD));
        user.setFullName("Test " + role.name());
        user.setRole(role);
        Long id = userRepository.save(user).getId();
        if (role == Role.CUSTOMER && userId == null) {
            userId = id;
        }
        String json = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, PASSWORD)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.data.accessToken");
    }

    private static <T extends AbstractMockHttpServletRequestBuilder<?>> T as(String token, T builder) {
        builder.header("Authorization", "Bearer " + token);
        return builder;
    }
}
