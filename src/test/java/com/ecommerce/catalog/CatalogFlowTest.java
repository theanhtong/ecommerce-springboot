package com.ecommerce.catalog;

import com.ecommerce.catalog.entity.Category;
import com.ecommerce.catalog.repository.CategoryRepository;
import com.ecommerce.support.IntegrationTest;
import com.ecommerce.user.entity.Role;
import com.ecommerce.user.entity.User;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;

import java.util.UUID;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CatalogFlowTest extends IntegrationTest {

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};

    @Autowired
    private CategoryRepository categoryRepository;

    private String adminToken;
    private Long categoryId;
    private String categorySlug;

    @BeforeEach
    void setUp() throws Exception {
        String email = "admin-" + UUID.randomUUID() + "@test.local";
        User admin = new User();
        admin.setEmail(email);
        admin.setPasswordHash(passwordEncoder.encode(PASSWORD));
        admin.setFullName("Test Admin");
        admin.setRole(Role.ADMIN);
        userRepository.save(admin);

        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, PASSWORD)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        adminToken = JsonPath.read(body, "$.data.accessToken");

        Category category = new Category();
        categorySlug = "test-" + UUID.randomUUID();
        category.setName("Test category");
        category.setSlug(categorySlug);
        categoryId = categoryRepository.save(category).getId();
    }

    @Test
    void uploadStoresValidImagesAndRejectsOthers() throws Exception {
        mvc.perform(admin(multipart("/api/admin/uploads/images")
                        .file(new MockMultipartFile("files", "a.png", "image/png", PNG))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.urls", hasSize(1)))
                .andExpect(jsonPath("$.data.urls[0]", startsWith("/uploads/images/")));

        mvc.perform(admin(multipart("/api/admin/uploads/images")
                        .file(new MockMultipartFile("files", "a.png", "image/png", "not an image".getBytes()))))
                .andExpect(status().isBadRequest());

        mvc.perform(multipart("/api/admin/uploads/images")
                        .file(new MockMultipartFile("files", "a.png", "image/png", PNG)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createGeneratesSlugSkuSortOrderAndThumbnail() throws Exception {
        String name = "Áo Thun Basic " + UUID.randomUUID().toString().substring(0, 8);
        String json = itemJson(name, "INACTIVE", """
                {"color":"Xanh","size":"s","price":150000,"quantity":5,"images":["/x1.jpg","/x2.jpg"]},
                {"color":"Xanh","size":"L","price":160000,"quantity":0,"sortOrder":5,"images":["/x1.jpg"]},
                {"color":"Đen","size":"M","price":150000,"quantity":3,"images":["/d1.jpg"]}
                """);
        String body = createItem(json).andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("INACTIVE"))
                .andExpect(jsonPath("$.data.thumbnailUrl").value("/x1.jpg"))
                .andExpect(jsonPath("$.data.models[*].sortOrder", contains(0, 5, 6)))
                .andExpect(jsonPath("$.data.models[0].size").value("S"))
                .andExpect(jsonPath("$.data.models[0].quantity").value(5))
                .andExpect(jsonPath("$.data.models[0].images", contains("/x1.jpg", "/x2.jpg")))
                .andReturn().getResponse().getContentAsString();

        Integer id = JsonPath.read(body, "$.data.id");
        String slug = JsonPath.read(body, "$.data.slug");
        org.assertj.core.api.Assertions.assertThat(slug).startsWith("ao-thun-basic-");
        org.assertj.core.api.Assertions.assertThat((String) JsonPath.read(body, "$.data.models[0].sku"))
                .isEqualTo("I" + id + "-XANH-S");
        org.assertj.core.api.Assertions.assertThat((String) JsonPath.read(body, "$.data.models[2].sku"))
                .isEqualTo("I" + id + "-DEN-M");

        createItem(itemJson(name, "INACTIVE", model("Trắng", "M", 100000, 1)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.slug").value(slug + "-2"));
    }

    @Test
    void createRejectsMissingOrDuplicateModels() throws Exception {
        createItem(itemJson("No models", "INACTIVE", ""))
                .andExpect(status().isBadRequest());

        createItem(itemJson("Dup", "INACTIVE", model("Xanh", "M", 1, 1) + "," + model("xanh", "m", 2, 1)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Duplicate model in request: xanh / M"));
    }

    @Test
    void modelRulesProtectActiveItems() throws Exception {
        String body = createItem(itemJson("Quần Jean", "ACTIVE", model("Xanh", "M", 300000, 2)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(body, "$.data.id");
        Integer modelId = JsonPath.read(body, "$.data.models[0].id");

        mvc.perform(admin(delete("/api/admin/items/{id}/models/{m}", id, modelId)))
                .andExpect(status().isConflict());

        mvc.perform(admin(put("/api/admin/items/{id}/models/{m}", id, modelId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"price\":300000,\"sortOrder\":0,\"status\":\"INACTIVE\",\"images\":[\"/a.jpg\"]}"))
                .andExpect(status().isConflict());

        String added = mvc.perform(admin(post("/api/admin/items/{id}/models", id))
                        .contentType(MediaType.APPLICATION_JSON).content(model("Xanh", "L", 310000, 0)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.models", hasSize(2)))
                .andExpect(jsonPath("$.data.models[1].sortOrder").value(1))
                .andReturn().getResponse().getContentAsString();
        Integer secondId = JsonPath.read(added, "$.data.models[1].id");

        mvc.perform(admin(post("/api/admin/items/{id}/models", id))
                        .contentType(MediaType.APPLICATION_JSON).content(model("XANH", "l", 1, 0)))
                .andExpect(status().isConflict());

        mvc.perform(admin(delete("/api/admin/items/{id}/models/{m}", id, secondId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.models", hasSize(1)));

        mvc.perform(admin(patch("/api/admin/items/{id}/status", id))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"INACTIVE\"}"))
                .andExpect(status().isOk());
        mvc.perform(admin(put("/api/admin/items/{id}/models/{m}", id, modelId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"price\":300000,\"sortOrder\":0,\"status\":\"INACTIVE\",\"images\":[\"/a.jpg\"]}"))
                .andExpect(status().isOk());
        mvc.perform(admin(patch("/api/admin/items/{id}/status", id))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"ACTIVE\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void colorHexIsSavedReusedAndExposed() throws Exception {
        String body = createItem(itemJson("Áo Polo", "ACTIVE", """
                {"color":"Đỏ","size":"M","price":200000,"quantity":3,"colorHex":"#B4532A","images":["/r.jpg"]},
                {"color":"Trắng","size":"M","price":200000,"quantity":3,"images":["/w.jpg"]}
                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.models[0].colorHex").value("#b4532a"))
                .andExpect(jsonPath("$.data.models[1].colorHex").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(body, "$.data.id");
        String slug = JsonPath.read(body, "$.data.slug");

        String added = mvc.perform(admin(post("/api/admin/items/{id}/models", id))
                        .contentType(MediaType.APPLICATION_JSON).content(model("đỏ", "L", 210000, 1)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.models[2].color").value("Đỏ"))
                .andExpect(jsonPath("$.data.models[2].colorHex").value("#b4532a"))
                .andReturn().getResponse().getContentAsString();
        Integer redL = JsonPath.read(added, "$.data.models[2].id");

        mvc.perform(admin(post("/api/admin/items/{id}/models", id)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"color\":\"Xanh\",\"size\":\"M\",\"price\":1,\"quantity\":0,\"colorHex\":\"blue\",\"images\":[\"/b.jpg\"]}"))
                .andExpect(status().isBadRequest());

        mvc.perform(admin(put("/api/admin/items/{id}/models/{m}", id, redL)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"price\":210000,\"sortOrder\":2,\"status\":\"ACTIVE\",\"colorHex\":\"#112233\",\"images\":[\"/r.jpg\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.models[2].colorHex").value("#112233"));
        mvc.perform(admin(put("/api/admin/items/{id}/models/{m}", id, redL)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"price\":220000,\"sortOrder\":2,\"status\":\"ACTIVE\",\"images\":[\"/r.jpg\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.models[2].colorHex").value("#112233"));

        mvc.perform(get("/api/items/{slug}", slug))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.colorHexes['Trắng']").doesNotExist())
                .andExpect(jsonPath("$.data.models[?(@.size == 'M' && @.color == 'Đỏ')].colorHex", contains("#b4532a")));
        mvc.perform(get("/api/items").param("category", categorySlug))
                .andExpect(jsonPath("$.data.content[0].colorHexes['Trắng']").doesNotExist())
                .andExpect(jsonPath("$.data.content[0].colorHexes.length()").value(1));
    }

    @Test
    void updateKeepsSlugUnlessOverridden() throws Exception {
        String body = createItem(itemJson("Áo Polo", "INACTIVE", model("Đen", "M", 1, 1)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(body, "$.data.id");
        String slug = JsonPath.read(body, "$.data.slug");

        String update = "{\"categoryId\":%d,\"name\":\"Áo Polo Mới\",\"gender\":\"MEN\"%s}";
        mvc.perform(admin(put("/api/admin/items/{id}", id)).contentType(MediaType.APPLICATION_JSON)
                        .content(update.formatted(categoryId, "")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Áo Polo Mới"))
                .andExpect(jsonPath("$.data.slug").value(slug));

        String custom = "polo-" + UUID.randomUUID();
        mvc.perform(admin(put("/api/admin/items/{id}", id)).contentType(MediaType.APPLICATION_JSON)
                        .content(update.formatted(categoryId, ",\"slug\":\"" + custom + "\"")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.slug").value(custom));
    }

    @Test
    void adjustStockUpdatesQuantityAndRejectsNegative() throws Exception {
        String body = createItem(itemJson("Áo Khoác", "INACTIVE", model("Xám", "L", 500000, 2)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(body, "$.data.id");
        Integer modelId = JsonPath.read(body, "$.data.models[0].id");

        mvc.perform(admin(post("/api/admin/items/{id}/models/{m}/stock", id, modelId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"change\":3}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.models[0].quantity").value(5));

        mvc.perform(admin(post("/api/admin/items/{id}/models/{m}/stock", id, modelId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"change\":-6}"))
                .andExpect(status().isConflict());

        mvc.perform(admin(post("/api/admin/items/{id}/models/{m}/stock", id, modelId))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"change\":0}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void publicListFiltersSortsAndHidesInactive() throws Exception {
        createItem(itemJson("Áo Sơ Mi", "ACTIVE", """
                {"color":"Trắng","size":"M","price":200000,"quantity":0,"images":["/w.jpg"]},
                {"color":"Xanh","size":"L","price":250000,"quantity":4,"images":["/b.jpg"]}
                """)).andExpect(status().isCreated());
        createItem(itemJson("Quần Kaki", "ACTIVE", model("Be", "M", 100000, 0)))
                .andExpect(status().isCreated());
        createItem(itemJson("Hidden", "INACTIVE", model("Đen", "M", 50000, 9)))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/items").param("category", categorySlug).param("sort", "price_asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(2))
                .andExpect(jsonPath("$.data.content[*].name", contains("Quần Kaki", "Áo Sơ Mi")))
                .andExpect(jsonPath("$.data.content[1].minPrice").value(200000))
                .andExpect(jsonPath("$.data.content[1].maxPrice").value(250000))
                .andExpect(jsonPath("$.data.content[1].colors", contains("Trắng", "Xanh")))
                .andExpect(jsonPath("$.data.content[1].thumbnailUrl").value("/w.jpg"))
                .andExpect(jsonPath("$.data.content[0].inStock").value(false));

        mvc.perform(get("/api/items").param("categoryId", categoryId.toString()).param("inStock", "true"))
                .andExpect(jsonPath("$.data.content[*].name", contains("Áo Sơ Mi")));

        mvc.perform(get("/api/items").param("categoryId", categoryId.toString()).param("color", "trắng")
                        .param("size", "m"))
                .andExpect(jsonPath("$.data.content[*].name", contains("Áo Sơ Mi")));

        mvc.perform(get("/api/items").param("categoryId", categoryId.toString()).param("minPrice", "150000"))
                .andExpect(jsonPath("$.data.content[*].name", contains("Áo Sơ Mi")));

        mvc.perform(get("/api/items").param("categoryId", categoryId.toString()).param("q", "kaki"))
                .andExpect(jsonPath("$.data.content[*].name", contains("Quần Kaki")));

        mvc.perform(get("/api/items").param("categoryId", categoryId.toString()).param("q", "%"))
                .andExpect(jsonPath("$.data.totalElements").value(0));

        mvc.perform(get("/api/items").param("sort", "cheapest")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/items").param("gender", "kids")).andExpect(status().isBadRequest());
    }

    @Test
    void publicDetailShowsOnlyActiveModelsAndHidesInactiveItems() throws Exception {
        String body = createItem(itemJson("Áo Hoodie", "ACTIVE", """
                {"color":"Đen","size":"M","price":400000,"quantity":2,"images":["/d1.jpg","/d2.jpg"]},
                {"color":"Đen","size":"L","price":420000,"quantity":0,"images":["/d1.jpg"]},
                {"color":"Kem","size":"M","price":400000,"quantity":1,"images":["/k1.jpg"]}
                """)).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(body, "$.data.id");
        String slug = JsonPath.read(body, "$.data.slug");
        Integer firstModel = JsonPath.read(body, "$.data.models[0].id");

        mvc.perform(admin(put("/api/admin/items/{id}/models/{m}", id, firstModel))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"price\":400000,\"sortOrder\":0,\"status\":\"INACTIVE\",\"images\":[\"/d1.jpg\"]}"))
                .andExpect(status().isOk());

        mvc.perform(get("/api/items/{slug}", slug))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.models", hasSize(2)))
                .andExpect(jsonPath("$.data.models[0].size").value("L"))
                .andExpect(jsonPath("$.data.models[0].inStock").value(false))
                .andExpect(jsonPath("$.data.models[1].availableQuantity").value(1))
                .andExpect(jsonPath("$.data.colors", contains("Đen", "Kem")))
                .andExpect(jsonPath("$.data.sizes", contains("L", "M")))
                .andExpect(jsonPath("$.data.minPrice").value(400000))
                .andExpect(jsonPath("$.data.maxPrice").value(420000))
                .andExpect(jsonPath("$.data.inStock").value(true))
                .andExpect(jsonPath("$.data.thumbnailUrl").value("/d1.jpg"));

        mvc.perform(admin(patch("/api/admin/items/{id}/status", id))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"INACTIVE\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/items/{slug}", slug)).andExpect(status().isNotFound());
        mvc.perform(get("/api/items/{slug}", "no-such-item-" + UUID.randomUUID())).andExpect(status().isNotFound());
    }

    private ResultActions createItem(String json) throws Exception {
        return mvc.perform(admin(post("/api/admin/items")).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String itemJson(String name, String status, String models) {
        return """
                {"categoryId":%d,"name":"%s","gender":"UNISEX","status":"%s","models":[%s]}
                """.formatted(categoryId, name, status, models);
    }

    private static String model(String color, String size, long price, int quantity) {
        return """
                {"color":"%s","size":"%s","price":%d,"quantity":%d,"images":["/%s.jpg"]}
                """.formatted(color, size, price, quantity, UUID.randomUUID());
    }

    private <T extends AbstractMockHttpServletRequestBuilder<?>> T admin(T builder) {
        builder.header("Authorization", "Bearer " + adminToken);
        return builder;
    }
}
