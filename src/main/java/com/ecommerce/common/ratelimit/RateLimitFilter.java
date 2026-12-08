package com.ecommerce.common.ratelimit;

import com.ecommerce.auth.security.JsonErrorWriter;
import com.ecommerce.common.exception.ErrorCode;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.server.PathContainer;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Slf4j
public class RateLimitFilter extends OncePerRequestFilter {

    public static final String LIMIT_HEADER = "X-RateLimit-Limit";
    public static final String REMAINING_HEADER = "X-RateLimit-Remaining";

    private final RateLimiter rateLimiter;
    private final RateLimitProperties properties;
    private final JsonErrorWriter errorWriter;
    private final List<RateLimitRule> rules;

    public RateLimitFilter(RateLimiter rateLimiter, RateLimitProperties properties, JsonErrorWriter errorWriter,
                           List<RateLimitRule> rules) {
        this.rateLimiter = rateLimiter;
        this.properties = properties;
        this.errorWriter = errorWriter;
        this.rules = rules;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !properties.enabled() || "OPTIONS".equalsIgnoreCase(request.getMethod());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        PathContainer path = PathContainer.parsePath(request.getRequestURI().substring(request.getContextPath().length()));
        String client = clientIp(request);
        RateLimiter.Decision tightest = null;
        for (RateLimitRule rule : rules) {
            if (!rule.matches(request.getMethod(), path)) {
                continue;
            }
            RateLimiter.Decision decision = rateLimiter.tryConsume(rule, client);
            if (!decision.allowed()) {
                log.warn("Rate limit {} exceeded by {} on {} {}", rule.name(), client, request.getMethod(),
                        request.getRequestURI());
                response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(decision.retryAfterSeconds()));
                response.setHeader(LIMIT_HEADER, String.valueOf(decision.limit()));
                response.setHeader(REMAINING_HEADER, "0");
                errorWriter.write(response, ErrorCode.TOO_MANY_REQUESTS,
                        "Too many requests, please try again in " + decision.retryAfterSeconds() + " seconds");
                return;
            }
            if (tightest == null) {
                tightest = decision;
            }
        }
        if (tightest != null) {
            response.setHeader(LIMIT_HEADER, String.valueOf(tightest.limit()));
            response.setHeader(REMAINING_HEADER, String.valueOf(tightest.remaining()));
        }
        chain.doFilter(request, response);
    }

    private String clientIp(HttpServletRequest request) {
        String header = properties.clientIpHeader();
        if (header != null && !header.isBlank()) {
            String value = request.getHeader(header);
            if (value != null && !value.isBlank()) {
                int comma = value.indexOf(',');
                return (comma < 0 ? value : value.substring(0, comma)).trim();
            }
        }
        return request.getRemoteAddr();
    }
}
