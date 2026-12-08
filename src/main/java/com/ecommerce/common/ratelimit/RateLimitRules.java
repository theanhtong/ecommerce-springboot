package com.ecommerce.common.ratelimit;

import java.time.Duration;
import java.util.List;

public final class RateLimitRules {

    public static final List<RateLimitRule> DEFAULT = List.of(
            RateLimitRule.of("auth-login", "POST", 10, Duration.ofMinutes(1), "/api/auth/login"),
            RateLimitRule.of("auth-register", "POST", 5, Duration.ofMinutes(10), "/api/auth/register"),
            RateLimitRule.of("auth-email", "POST", 5, Duration.ofMinutes(15),
                    "/api/auth/forgot-password", "/api/auth/resend-verification"),
            RateLimitRule.of("auth-token", "POST", 10, Duration.ofMinutes(15),
                    "/api/auth/reset-password", "/api/auth/verify-email"),
            RateLimitRule.of("auth-refresh", "POST", 30, Duration.ofMinutes(1), "/api/auth/refresh"),
            RateLimitRule.of("order-place", "POST", 10, Duration.ofMinutes(1), "/api/orders"),
            RateLimitRule.of("payment-webhook", "POST", 120, Duration.ofMinutes(1), "/api/payments/sepay/webhook"),
            RateLimitRule.of("api", null, 300, Duration.ofMinutes(1), "/api/**")
    );

    private RateLimitRules() {
    }
}
