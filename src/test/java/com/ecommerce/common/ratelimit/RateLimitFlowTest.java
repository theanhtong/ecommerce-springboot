package com.ecommerce.common.ratelimit;

import com.ecommerce.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@TestPropertySource(properties = {
        "app.rate-limit.enabled=true",
        "app.rate-limit.client-ip-header=X-Forwarded-For"
})
class RateLimitFlowTest extends IntegrationTest {

    @Test
    void loginIsLimitedPerClientIp() throws Exception {
        String ip = randomIp();
        for (int i = 1; i <= 10; i++) {
            login(ip).andExpect(status().isUnauthorized())
                    .andExpect(header().string(RateLimitFilter.LIMIT_HEADER, "10"))
                    .andExpect(header().string(RateLimitFilter.REMAINING_HEADER, String.valueOf(10 - i)));
        }
        login(ip).andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(header().string(RateLimitFilter.REMAINING_HEADER, "0"))
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.code").value("TOO_MANY_REQUESTS"))
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.startsWith("Too many requests, please try again in ")));

        login(randomIp()).andExpect(status().isUnauthorized());
        login(ip + ", 10.0.0.1").andExpect(status().isTooManyRequests());
    }

    @Test
    void passwordResetEmailsAreLimited() throws Exception {
        String ip = randomIp();
        for (int i = 0; i < 5; i++) {
            forgot(ip).andExpect(status().isOk());
        }
        forgot(ip).andExpect(status().isTooManyRequests());
    }

    @Test
    void rejectedRequestsKeepCorsHeaders() throws Exception {
        String ip = randomIp();
        for (int i = 0; i < 5; i++) {
            forgot(ip);
        }
        mvc.perform(post("/api/auth/forgot-password").header("X-Forwarded-For", ip)
                        .header("Origin", "http://localhost:3000")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"nobody@test.local\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:3000"));
    }

    @Test
    void otherEndpointsUseTheGeneralLimit() throws Exception {
        mvc.perform(get("/api/categories").header("X-Forwarded-For", randomIp()))
                .andExpect(status().isOk())
                .andExpect(header().string(RateLimitFilter.LIMIT_HEADER, "300"))
                .andExpect(header().string(RateLimitFilter.REMAINING_HEADER, "299"));
        mvc.perform(get("/v3/api-docs").header("X-Forwarded-For", randomIp()))
                .andExpect(header().doesNotExist(RateLimitFilter.LIMIT_HEADER));
    }

    private ResultActions login(String ip) throws Exception {
        return mvc.perform(post("/api/auth/login").header("X-Forwarded-For", ip)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"nobody@test.local\",\"password\":\"wrong-password\"}"));
    }

    private ResultActions forgot(String ip) throws Exception {
        return mvc.perform(post("/api/auth/forgot-password").header("X-Forwarded-For", ip)
                .contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"nobody@test.local\"}"));
    }

    private static String randomIp() {
        int n = UUID.randomUUID().hashCode() & 0xFFFFFF;
        return "10." + (n >> 16) + "." + ((n >> 8) & 0xFF) + "." + (n & 0xFF);
    }
}
