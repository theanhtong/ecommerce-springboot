package com.ecommerce.auth.controller;

import com.ecommerce.auth.config.AuthProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
@RequiredArgsConstructor
public class RefreshTokenCookie {

    private final AuthProperties authProperties;

    public String create(String rawToken) {
        return build(rawToken, authProperties.refreshTokenTtl());
    }

    public String clear() {
        return build("", Duration.ZERO);
    }

    private String build(String value, Duration maxAge) {
        return ResponseCookie.from(AuthProperties.REFRESH_COOKIE_NAME, value)
                .httpOnly(true)
                .secure(authProperties.cookieSecure())
                .sameSite("Strict")
                .path(AuthProperties.REFRESH_COOKIE_PATH)
                .maxAge(maxAge)
                .build()
                .toString();
    }
}
