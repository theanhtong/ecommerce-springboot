package com.ecommerce.media.dto;

import java.util.List;

public record ImageCleanupResponse(
        boolean dryRun,
        int olderThanHours,
        int scanned,
        int referenced,
        int tooRecent,
        int orphans,
        int deleted,
        long freedBytes,
        List<String> orphanUrls
) {
}
