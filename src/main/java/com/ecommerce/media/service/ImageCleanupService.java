package com.ecommerce.media.service;

import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.common.storage.StorageService;
import com.ecommerce.common.storage.StoredFile;
import com.ecommerce.media.dto.ImageCleanupResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class ImageCleanupService {

    public static final int MIN_AGE_HOURS = 1;
    private static final int MAX_LISTED = 200;

    private final StorageService storageService;
    private final JdbcClient jdbc;

    @Value("${app.media.cleanup.enabled:true}")
    private boolean scheduledEnabled;

    @Value("${app.media.cleanup.older-than-hours:24}")
    private int scheduledOlderThanHours;

    public ImageCleanupResponse cleanup(boolean dryRun, int olderThanHours) {
        if (olderThanHours < MIN_AGE_HOURS) {
            throw new BadRequestException("olderThanHours must be at least " + MIN_AGE_HOURS);
        }
        Instant cutoff = Instant.now().minus(Duration.ofHours(olderThanHours));
        List<StoredFile> files = storageService.list("images");
        Set<String> used = referencedUrls();

        int referenced = 0;
        int tooRecent = 0;
        List<StoredFile> orphans = new ArrayList<>();
        for (StoredFile file : files) {
            if (used.contains(file.url())) {
                referenced++;
            } else if (file.lastModified().isAfter(cutoff)) {
                tooRecent++;
            } else {
                orphans.add(file);
            }
        }

        int deleted = 0;
        long freed = 0;
        if (!dryRun) {
            Set<String> stillUsed = referencedUrls();
            for (StoredFile orphan : orphans) {
                if (!stillUsed.contains(orphan.url()) && storageService.delete(orphan.url())) {
                    deleted++;
                    freed += orphan.size();
                }
            }
            log.info("Image cleanup removed {} of {} orphan files, freed {} bytes", deleted, orphans.size(), freed);
        }

        List<String> listed = orphans.stream().limit(MAX_LISTED).map(StoredFile::url).toList();
        return new ImageCleanupResponse(dryRun, olderThanHours, files.size(), referenced, tooRecent,
                orphans.size(), deleted, dryRun ? orphans.stream().mapToLong(StoredFile::size).sum() : freed, listed);
    }

    @Scheduled(cron = "${app.media.cleanup.cron:0 30 3 * * *}")
    public void scheduledCleanup() {
        if (!scheduledEnabled) {
            return;
        }
        try {
            cleanup(false, Math.max(scheduledOlderThanHours, MIN_AGE_HOURS));
        } catch (RuntimeException e) {
            log.error("Scheduled image cleanup failed", e);
        }
    }

    private Set<String> referencedUrls() {
        return new HashSet<>(jdbc.sql("""
                        SELECT url FROM model_images
                        UNION
                        SELECT image_url FROM order_items WHERE image_url IS NOT NULL
                        """)
                .query(String.class)
                .list());
    }
}
