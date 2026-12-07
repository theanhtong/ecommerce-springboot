package com.ecommerce.cart;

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

import java.util.UUID;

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
class CartFlowTest {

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
    private Long blueL;
    private Long blackM;

    @BeforeEach
    void setUp() throws Exception {
        adminToken = loginAs(Role.ADMIN);
        customerToken = loginAs(Role.CUSTOMER);

        Category category = new Category();
        category.setName("Cart test");
        category.setSlug("cart-test-" + UUID.randomUUID());
        Long categoryId = categoryRepository.save(category).getId();

        String body = mvc.perform(as(adminToken, post("/api/admin/items"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"categoryId":%d,"name":"Áo Cart Test","status":"ACTIVE","models":[
                                  {"color":"Xanh","size":"S","price":150000,"quantity":5,"images":["/xs.jpg","/xs2.jpg"]},
                                  {"color":"Xanh","size":"L","price":160000,"quantity":0,"images":["/xl.jpg"]},
                                  {"color":"Đen","size":"M","price":155000,"quantity":3,"images":["/dm.jpg"]}
                                ]}
                                """.formatted(categoryId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        itemId = id(body, "$.data.id");
        blueS = id(body, "$.data.models[0].id");
        blueL = id(body, "$.data.models[1].id");
        blackM = id(body, "$.data.models[2].id");
    }

    @Test
    void cartRequiresCustomerLogin() throws Exception {
        mvc.perform(get("/api/cart")).andExpect(status().isUnauthorized());
        mvc.perform(as(adminToken, get("/api/cart"))).andExpect(status().isForbidden());
        mvc.perform(as(customerToken, get("/api/cart")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items", hasSize(0)))
                .andExpect(jsonPath("$.data.purchasableSubtotal").value(0));
    }

    @Test
    void addMergesSameModelAndComputesTotals() throws Exception {
        add(blueS, 2).andExpect(status().isOk());
        add(blackM, 1).andExpect(status().isOk());
        add(blueS, 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Added to cart"))
                .andExpect(jsonPath("$.data.lineCount").value(2))
                .andExpect(jsonPath("$.data.totalQuantity").value(4))
                .andExpect(jsonPath("$.data.purchasableSubtotal").value(3 * 150000 + 155000))
                .andExpect(jsonPath("$.data.items[*].modelId", contains(blackM.intValue(), blueS.intValue())))
                .andExpect(jsonPath("$.data.items[1].quantity").value(3))
                .andExpect(jsonPath("$.data.items[1].lineTotal").value(450000))
                .andExpect(jsonPath("$.data.items[1].imageUrl").value("/xs.jpg"))
                .andExpect(jsonPath("$.data.items[1].itemName").value("Áo Cart Test"))
                .andExpect(jsonPath("$.data.items[1].availableQuantity").value(5))
                .andExpect(jsonPath("$.data.items[1].status").value("AVAILABLE"));
    }

    @Test
    void addRejectsOutOfStockOverStockAndUnknownModels() throws Exception {
        add(blueL, 1)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Product option Xanh / L is out of stock"));

        add(blueS, 4).andExpect(status().isOk());
        add(blueS, 2)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Only 5 left in stock for Xanh / S"));

        add(999_999_999L, 1).andExpect(status().isNotFound());
        add(blueS, 0).andExpect(status().isBadRequest());
    }

    @Test
    void addRejectsInactiveModelOrItem() throws Exception {
        mvc.perform(as(adminToken, put("/api/admin/items/{id}/models/{m}", itemId, blackM))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"price\":155000,\"sortOrder\":2,\"status\":\"INACTIVE\",\"images\":[\"/dm.jpg\"]}"))
                .andExpect(status().isOk());
        add(blackM, 1).andExpect(status().isNotFound());

        setItemStatus("INACTIVE");
        add(blueS, 1).andExpect(status().isNotFound());
    }

    @Test
    void updateQuantityRespectsStock() throws Exception {
        Long lineId = id(add(blueS, 1).andReturn().getResponse().getContentAsString(), "$.data.items[0].id");

        update(lineId, 5)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].quantity").value(5));
        update(lineId, 6)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Only 5 left in stock for Xanh / S"));
        update(lineId, 0).andExpect(status().isBadRequest());
    }

    @Test
    void cartShowsLiveStatusWhenStockOrStatusChanges() throws Exception {
        add(blueS, 4);
        add(blackM, 2);

        adjustStock(blueS, -3);
        adjustStock(blackM, -3);

        mvc.perform(as(customerToken, get("/api/cart")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].status").value("OUT_OF_STOCK"))
                .andExpect(jsonPath("$.data.items[0].purchasable").value(false))
                .andExpect(jsonPath("$.data.items[1].status").value("INSUFFICIENT_STOCK"))
                .andExpect(jsonPath("$.data.items[1].availableQuantity").value(2))
                .andExpect(jsonPath("$.data.purchasableSubtotal").value(0));

        Long blueLine = id(mvc.perform(as(customerToken, get("/api/cart"))).andReturn().getResponse()
                .getContentAsString(), "$.data.items[1].id");
        update(blueLine, 1).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[1].status").value("AVAILABLE"))
                .andExpect(jsonPath("$.data.purchasableSubtotal").value(150000));

        setItemStatus("INACTIVE");
        mvc.perform(as(customerToken, get("/api/cart")))
                .andExpect(jsonPath("$.data.items[*].status", contains("UNAVAILABLE", "UNAVAILABLE")))
                .andExpect(jsonPath("$.data.purchasableSubtotal").value(0));
        update(blueLine, 1)
                .andExpect(status().isConflict());
    }

    @Test
    void removeOneManyOrAll() throws Exception {
        add(blueS, 1);
        String body = add(blackM, 1).andReturn().getResponse().getContentAsString();
        Long blackLine = id(body, "$.data.items[0].id");
        Long blueLine = id(body, "$.data.items[1].id");

        mvc.perform(as(customerToken, delete("/api/cart/items/{id}", blackLine)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.lineCount").value(1));
        mvc.perform(as(customerToken, delete("/api/cart/items/{id}", blackLine)))
                .andExpect(status().isNotFound());

        add(blackM, 1);
        mvc.perform(as(customerToken, delete("/api/cart/items")).param("ids", blueLine.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[*].modelId", contains(blackM.intValue())));

        mvc.perform(as(customerToken, delete("/api/cart")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Cart cleared"))
                .andExpect(jsonPath("$.data.items", hasSize(0)));
    }

    @Test
    void customersCannotTouchEachOthersCart() throws Exception {
        Long lineId = id(add(blueS, 1).andReturn().getResponse().getContentAsString(), "$.data.items[0].id");
        String otherToken = loginAs(Role.CUSTOMER);

        mvc.perform(as(otherToken, get("/api/cart"))).andExpect(jsonPath("$.data.items", hasSize(0)));
        mvc.perform(as(otherToken, patch("/api/cart/items/{id}", lineId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"quantity\":2}"))
                .andExpect(status().isNotFound());
        mvc.perform(as(otherToken, delete("/api/cart/items/{id}", lineId))).andExpect(status().isNotFound());
        mvc.perform(as(otherToken, delete("/api/cart/items")).param("ids", lineId.toString()))
                .andExpect(status().isOk());

        mvc.perform(as(customerToken, get("/api/cart")))
                .andExpect(jsonPath("$.data.items[0].quantity").value(1));
    }

    private ResultActions add(Long modelId, int quantity) throws Exception {
        return mvc.perform(as(customerToken, post("/api/cart/items")).contentType(MediaType.APPLICATION_JSON)
                .content("{\"modelId\":%d,\"quantity\":%d}".formatted(modelId, quantity)));
    }

    private ResultActions update(Long lineId, int quantity) throws Exception {
        return mvc.perform(as(customerToken, patch("/api/cart/items/{id}", lineId))
                .contentType(MediaType.APPLICATION_JSON).content("{\"quantity\":%d}".formatted(quantity)));
    }

    private void adjustStock(Long modelId, int change) throws Exception {
        mvc.perform(as(adminToken, post("/api/admin/items/{id}/models/{m}/stock", itemId, modelId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"change\":%d}".formatted(change)))
                .andExpect(status().isOk());
    }

    private void setItemStatus(String status) throws Exception {
        mvc.perform(as(adminToken, patch("/api/admin/items/{id}/status", itemId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"%s\"}".formatted(status)))
                .andExpect(status().isOk());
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
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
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
