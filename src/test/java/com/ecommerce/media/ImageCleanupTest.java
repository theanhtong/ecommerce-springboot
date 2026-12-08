package com.ecommerce.media;

import com.ecommerce.common.storage.LocalStorageService;
import com.ecommerce.media.dto.ImageCleanupResponse;
import com.ecommerce.media.service.ImageCleanupService;
import com.ecommerce.common.exception.BadRequestException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest(properties = {
        "app.storage.local-dir=target/test-uploads",
        "app.media.cleanup.enabled=false"
})
@Transactional
class ImageCleanupTest {

    @Autowired
    private ImageCleanupService cleanupService;

    @Autowired
    private LocalStorageService storage;

    @Autowired
    private JdbcClient jdbc;

    @Test
    void deletesOnlyOldUnreferencedImages() throws Exception {
        String folder = "images/test-" + UUID.randomUUID();
        String orphanOld = storage.store(folder, "orphan-old.png", new byte[]{1, 2, 3});
        String orphanNew = storage.store(folder, "orphan-new.png", new byte[]{4});
        String usedByModel = storage.store(folder, "used-model.png", new byte[]{5});
        String usedByOrder = storage.store(folder, "used-order.png", new byte[]{6});
        age(orphanOld, usedByModel, usedByOrder);

        Long modelId = jdbc.sql("SELECT id FROM item_models ORDER BY id LIMIT 1").query(Long.class).optional().orElse(null);
        Long orderItemId = jdbc.sql("SELECT id FROM order_items ORDER BY id LIMIT 1").query(Long.class).optional().orElse(null);
        org.junit.jupiter.api.Assumptions.assumeTrue(modelId != null && orderItemId != null,
                "needs at least one model and one order item in the database");
        jdbc.sql("INSERT INTO model_images (model_id, url, sort_order) VALUES (:m, :u, 99)")
                .param("m", modelId).param("u", usedByModel).update();
        jdbc.sql("UPDATE order_items SET image_url = :u WHERE id = :id").param("u", usedByOrder).param("id", orderItemId).update();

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
