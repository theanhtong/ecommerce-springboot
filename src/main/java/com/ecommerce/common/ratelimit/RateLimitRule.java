package com.ecommerce.common.ratelimit;

import org.springframework.http.server.PathContainer;
import org.springframework.web.util.pattern.PathPattern;
import org.springframework.web.util.pattern.PathPatternParser;

import java.time.Duration;
import java.util.List;

public record RateLimitRule(String name, String method, List<PathPattern> patterns, int capacity, Duration period) {

    public static RateLimitRule of(String name, String method, int capacity, Duration period, String... paths) {
        List<PathPattern> patterns = java.util.Arrays.stream(paths).map(PathPatternParser.defaultInstance::parse).toList();
        return new RateLimitRule(name, method, patterns, capacity, period);
    }

    public boolean matches(String requestMethod, PathContainer path) {
        return (method == null || method.equalsIgnoreCase(requestMethod))
                && patterns.stream().anyMatch(p -> p.matches(path));
    }
}
