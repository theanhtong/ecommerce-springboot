package com.ecommerce.catalog;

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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class CategoryFlowTest {

    private static final String PASSWORD = "password123";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String adminToken;
    private String suffix;

    @BeforeEach
    void setUp() throws Exception {
        adminToken = loginAs(Role.ADMIN);
        suffix = UUID.randomUUID().toString().substring(0, 8);
    }

    @Test
    void createAssignsNextSortOrderAndListIsOrdered() throws Exception {
        Long a = idOf(create("Quần " + suffix, null));
        Long b = idOf(create("Áo " + suffix, 0));
        Long c = idOf(create("Phụ kiện " + suffix, null));

        int sortA = sortOrderOf(a);
        assertThat(sortOrderOf(c)).isEqualTo(sortA + 1);
        assertThat(sortOrderOf(b)).isZero();

        String body = mvc.perform(get("/api/categories")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        List<Integer> ids = JsonPath.read(body, "$.data[*].id");
        assertThat(ids.indexOf(b.intValue())).isLessThan(ids.indexOf(a.intValue()));
        assertThat(ids.indexOf(a.intValue())).isLessThan(ids.indexOf(c.intValue()));

        create("  quần " + suffix + "  ", null).andExpect(status().isConflict());
        create("!!!", null).andExpect(status().isBadRequest());
    }

    @Test
    void updateKeepsSlugUnlessOverriddenAndRejectsDuplicates() throws Exception {
        Long id = idOf(create("Áo Thun " + suffix, null));
        idOf(create("Áo Polo " + suffix, null));
        String slug = "ao-thun-" + suffix;

        update(id, "Áo Phông " + suffix, null, 5)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Category updated successfully"))
                .andExpect(jsonPath("$.data.name").value("Áo Phông " + suffix))
                .andExpect(jsonPath("$.data.slug").value(slug))
                .andExpect(jsonPath("$.data.sortOrder").value(5));

        update(id, "Áo Phông " + suffix, "Ao Phong " + suffix, 5)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.slug").value("ao-phong-" + suffix));

        update(id, "áo polo " + suffix, null, 5)
                .andExpect(status().isConflict());
        update(id, "Áo Phông " + suffix, "ao-polo-" + suffix, 5)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Slug 'ao-polo-" + suffix + "' is already used by another category"));
        update(999_999_999L, "X", null, 0).andExpect(status().isNotFound());
    }

    @Test
    void deleteIsBlockedWhileItemsExist() throws Exception {
        Long id = idOf(create("Váy " + suffix, null));
        String item = mvc.perform(as(adminToken, post("/api/admin/items")).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"categoryId":%d,"name":"Váy test","models":[
                                  {"color":"Đỏ","size":"M","price":200000,"quantity":1,"images":["/v.jpg"]}]}
                                """.formatted(id)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();

        mvc.perform(as(adminToken, delete("/api/categories/{id}", id)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Category still has 1 item(s), move or delete them before deleting the category"));

        Long other = idOf(create("Đầm " + suffix, null));
        Long itemId = ((Number) JsonPath.read(item, "$.data.id")).longValue();
        mvc.perform(as(adminToken, put("/api/admin/items/{id}", itemId)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"categoryId\":%d,\"name\":\"Váy test\",\"gender\":\"WOMEN\"}".formatted(other)))
                .andExpect(status().isOk());

        mvc.perform(as(adminToken, delete("/api/categories/{id}", id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Category deleted successfully"));
        mvc.perform(get("/api/categories/{id}", id)).andExpect(status().isNotFound());
    }

    @Test
    void onlyAdminCanChangeCategories() throws Exception {
        Long id = idOf(create("Mũ " + suffix, null));
        String customer = loginAs(Role.CUSTOMER);
        String body = "{\"name\":\"X\",\"sortOrder\":0}";

        mvc.perform(put("/api/categories/{id}", id).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        mvc.perform(as(customer, put("/api/categories/{id}", id)).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        mvc.perform(as(customer, delete("/api/categories/{id}", id))).andExpect(status().isForbidden());
        mvc.perform(get("/api/categories/{id}", id)).andExpect(status().isOk());
    }

    private ResultActions create(String name, Integer sortOrder) throws Exception {
        String body = sortOrder == null ? "{\"name\":\"%s\"}".formatted(name)
                : "{\"name\":\"%s\",\"sortOrder\":%d}".formatted(name, sortOrder);
        return mvc.perform(as(adminToken, post("/api/categories")).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions update(Long id, String name, String slug, int sortOrder) throws Exception {
        String body = slug == null ? "{\"name\":\"%s\",\"sortOrder\":%d}".formatted(name, sortOrder)
                : "{\"name\":\"%s\",\"slug\":\"%s\",\"sortOrder\":%d}".formatted(name, slug, sortOrder);
        return mvc.perform(as(adminToken, put("/api/categories/{id}", id)).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private int sortOrderOf(Long id) throws Exception {
        String body = mvc.perform(get("/api/categories/{id}", id)).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.sortOrder");
    }

    private static Long idOf(ResultActions result) throws Exception {
        String body = result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.data.id")).longValue();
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

    private static <T extends AbstractMockHttpServletRequestBuilder<?>> T as(String token, T builder) {
        builder.header("Authorization", "Bearer " + token);
        return builder;
    }
}
