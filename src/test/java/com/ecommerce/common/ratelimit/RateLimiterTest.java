package com.ecommerce.common.ratelimit;

import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;

class RateLimiterTest {

    private final AtomicLong clock = new AtomicLong(1_000_000_000L);
    private final RateLimitRule rule = RateLimitRule.of("test", "POST", 3, Duration.ofSeconds(30), "/x");

    @Test
    void allowsUpToCapacityThenRefillsOverTime() {
        RateLimiter limiter = new RateLimiter(clock::get, 1000);
        assertThat(limiter.tryConsume(rule, "a").remaining()).isEqualTo(2);
        assertThat(limiter.tryConsume(rule, "a").remaining()).isEqualTo(1);
        assertThat(limiter.tryConsume(rule, "a").remaining()).isZero();

        RateLimiter.Decision denied = limiter.tryConsume(rule, "a");
        assertThat(denied.allowed()).isFalse();
        assertThat(denied.retryAfterSeconds()).isEqualTo(10);
        assertThat(limiter.tryConsume(rule, "b").allowed()).isTrue();

        clock.addAndGet(Duration.ofSeconds(9).toNanos());
        assertThat(limiter.tryConsume(rule, "a").retryAfterSeconds()).isEqualTo(1);
        clock.addAndGet(Duration.ofSeconds(1).toNanos());
        assertThat(limiter.tryConsume(rule, "a").allowed()).isTrue();
        assertThat(limiter.tryConsume(rule, "a").allowed()).isFalse();
    }

    @Test
    void idleBucketsAreEvicted() {
        RateLimiter limiter = new RateLimiter(clock::get, 1000);
        limiter.tryConsume(rule, "a");
        limiter.tryConsume(rule, "a");
        limiter.tryConsume(rule, "b");
        assertThat(limiter.trackedKeys()).isEqualTo(2);
        clock.addAndGet(Duration.ofSeconds(10).toNanos());
        limiter.cleanup();
        assertThat(limiter.trackedKeys()).isEqualTo(1);
        clock.addAndGet(Duration.ofSeconds(10).toNanos());
        limiter.cleanup();
        assertThat(limiter.trackedKeys()).isZero();
    }

    @Test
    void stopsTrackingWhenTooManyKeys() {
        RateLimiter limiter = new RateLimiter(clock::get, 3);
        for (int i = 0; i < 5; i++) {
            assertThat(limiter.tryConsume(rule, "ip" + i).allowed()).isTrue();
        }
        assertThat(limiter.trackedKeys()).isLessThanOrEqualTo(3);
    }
}
