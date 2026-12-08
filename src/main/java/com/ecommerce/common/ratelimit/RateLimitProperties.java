package com.ecommerce.common.ratelimit;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.rate-limit")
public record RateLimitProperties(boolean enabled, String clientIpHeader, int maxTrackedKeys) {

    public RateLimitProperties {
        if (maxTrackedKeys <= 0) {
            maxTrackedKeys = 100_000;
        }
    }
}
