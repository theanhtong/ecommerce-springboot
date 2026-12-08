package com.ecommerce.common.storage;

import java.time.Instant;

public record StoredFile(String url, long size, Instant lastModified) {
}
