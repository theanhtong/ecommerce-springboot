package com.ecommerce.media;

import com.ecommerce.catalog.entity.Category;
import com.ecommerce.catalog.repository.CategoryRepository;
import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.common.storage.LocalStorageService;
import com.ecommerce.media.dto.ImageCleanupResponse;
import com.ecommerce.media.service.ImageCleanupService;
import com.ecommerce.support.IntegrationTest;
import com.ecommerce.user.entity.Role;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ImageCleanupTest extends IntegrationTest {

    @Autowired
    private ImageCleanupService cleanupService;

    @Autowired
    private LocalStorageService storage;

    @Autowired
    private CategoryRepository categoryRepository;

    @Test
    void deletesOnlyOldUnreferencedImages() throws Exception {
        String folder = "images/test-" + UUID.randomUUID();
        String orphanOld = storage.store(folder, "orphan-old.png", new byte[]{1, 2, 3});
        String orphanNew = storage.store(folder, "orphan-new.png", new byte[]{4});
        String usedByModel = storage.store(folder, "used-model.png", new byte[]{5});
        String usedByOrder = storage.store(folder, "used-order.png", new byte[]{6});
        age(orphanOld, usedByModel, usedByOrder);
        referenceFromOrderThenModel(usedByOrder, usedByModel);

        ImageCleanupResponse dry = cleanupService.cleanup(true, 24);
        assertThat(dry.orphanUrls()).contains(orphanOld).doesNotContain(orphanNew, usedByModel, usedByOrder);
        assertThat(dry.deleted()).isZero();
        assertThat(Files.exists(path(orphanOld))).isTrue();

        ImageCleanupResponse real = cleanupService.cleanup(false, 24);
        assertThat(real.deleted()).isEqualTo(real.orphans());
        assertThat(Files.exists(path(orphanOld))).isFalse();
        assertThat(Files.exists(path(orphanNew))).isTrue();
        assertThat(Files.exists(path(usedByModel))).isTrue();
        assertThat(Files.exists(path(usedByOrder))).isTrue();

        assertThatThrownBy(() -> cleanupService.cleanup(true, 0)).isInstanceOf(BadRequestException.class);
        assertThat(storage.delete("/etc/passwd")).isFalse();
    }

    private void referenceFromOrderThenModel(String orderImage, String modelImage) throws Exception {
        String admin = loginAs(Role.ADMIN);
        String customer = loginAs(Role.CUSTOMER);
        Category category = new Category();
        category.setName("Cleanup test");
        category.setSlug("cleanup-test-" + UUID.randomUUID());
        Long categoryId = categoryRepository.save(category).getId();

        String item = mvc.perform(as(admin, post("/api/admin/items")).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"categoryId":%d,"name":"Áo Cleanup","status":"ACTIVE","models":[
                                  {"color":"Xanh","size":"S","price":100000,"quantity":5,"images":["%s"]}]}
                                """.formatted(categoryId, orderImage)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Long itemId = id(item, "$.data.id");
        Long modelId = id(item, "$.data.models[0].id");

        Long addressId = id(mvc.perform(as(customer, post("/api/addresses")).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"recipientName":"Nguyễn Văn A","recipientPhone":"0912345678",
                                 "province":"TP. Hồ Chí Minh","ward":"Phường Bến Nghé","streetAddress":"12 Lê Lợi"}
                                """))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.data.id");
        mvc.perform(as(customer, post("/api/orders")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"modelId\":%d,\"quantity\":1,\"addressId\":%d,\"paymentMethod\":\"COD\"}"
                                .formatted(modelId, addressId)))
                .andExpect(status().isCreated());

        mvc.perform(as(admin, put("/api/admin/items/{id}/models/{m}", itemId, modelId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"price\":100000,\"sortOrder\":0,\"status\":\"ACTIVE\",\"images\":[\"%s\"]}".formatted(modelImage)))
                .andExpect(status().isOk());
    }

    private void age(String... urls) throws Exception {
        FileTime old = FileTime.from(Instant.now().minus(Duration.ofHours(48)));
        for (String url : urls) {
            Files.setLastModifiedTime(path(url), old);
        }
    }

    private Path path(String url) {
        return storage.root().resolve(url.substring("/uploads/".length()));
    }
}
