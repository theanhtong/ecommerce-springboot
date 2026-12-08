package com.ecommerce.common.ratelimit;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongSupplier;

@Slf4j
@Component
public class RateLimiter {

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final LongSupplier nanoClock;
    private final int maxTrackedKeys;

    @Autowired
    public RateLimiter(RateLimitProperties properties) {
        this(System::nanoTime, properties.maxTrackedKeys());
    }

    RateLimiter(LongSupplier nanoClock, int maxTrackedKeys) {
        this.nanoClock = nanoClock;
        this.maxTrackedKeys = maxTrackedKeys;
    }

    public Decision tryConsume(RateLimitRule rule, String client) {
        long now = nanoClock.getAsLong();
        if (buckets.size() >= maxTrackedKeys) {
            evictIdle(now);
        }
        Bucket bucket = buckets.computeIfAbsent(rule.name() + '|' + client, k -> new Bucket(rule, now));
        return bucket.tryConsume(now);
    }

    @Scheduled(fixedDelay = 300_000, initialDelay = 300_000)
    public void cleanup() {
        int removed = evictIdle(nanoClock.getAsLong());
        if (removed > 0) {
            log.debug("Rate limiter removed {} idle buckets, {} left", removed, buckets.size());
        }
    }

    int trackedKeys() {
        return buckets.size();
    }

    private int evictIdle(long now) {
        int before = buckets.size();
        buckets.values().removeIf(b -> b.isFull(now));
        if (buckets.size() >= maxTrackedKeys) {
            log.warn("Rate limiter tracks {} keys, clearing all buckets", buckets.size());
            buckets.clear();
        }
        return before - buckets.size();
    }

    public record Decision(boolean allowed, int limit, int remaining, long retryAfterSeconds) {
    }

    private static final class Bucket {

        private final int capacity;
        private final double tokensPerNano;
        private double tokens;
        private long updatedAt;

        Bucket(RateLimitRule rule, long now) {
            this.capacity = rule.capacity();
            this.tokensPerNano = (double) rule.capacity() / rule.period().toNanos();
            this.tokens = rule.capacity();
            this.updatedAt = now;
        }

        synchronized Decision tryConsume(long now) {
            refill(now);
            if (tokens >= 1) {
                tokens -= 1;
                return new Decision(true, capacity, (int) Math.floor(tokens), 0);
            }
            long waitNanos = (long) Math.ceil((1 - tokens) / tokensPerNano);
            return new Decision(false, capacity, 0, Math.max(1, (waitNanos + 999_999_999L) / 1_000_000_000L));
        }

        synchronized boolean isFull(long now) {
            refill(now);
            return tokens >= capacity;
        }

        private void refill(long now) {
            long elapsed = now - updatedAt;
            if (elapsed > 0) {
                tokens = Math.min(capacity, tokens + elapsed * tokensPerNano);
                updatedAt = now;
            }
        }
    }
}
