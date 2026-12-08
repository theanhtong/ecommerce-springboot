package com.ecommerce.auth;

import com.ecommerce.user.entity.Role;
import com.ecommerce.user.entity.User;
import com.ecommerce.user.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthFlowTest {

    private static final String PASSWORD = "password123";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void registerCreatesAccountWithoutLoggingIn() throws Exception {
        MvcResult result = register(randomEmail())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Registered successfully, please check your email to verify your account"))
                .andExpect(jsonPath("$.data").doesNotExist())
                .andReturn();

        assertThat(result.getResponse().getCookie("refresh_token")).isNull();
        assertThat(result.getResponse().getHeader("Set-Cookie")).isNull();
    }

    @Test
    void loginReturnsAccessTokenAndHttpOnlyRefreshCookie() throws Exception {
        String email = randomEmail();
        register(email);

        MvcResult result = login(email, PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.data.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.data.user.role").value("CUSTOMER"))
                .andReturn();

        Cookie cookie = result.getResponse().getCookie("refresh_token");
        assertThat(cookie).isNotNull();
        assertThat(cookie.isHttpOnly()).isTrue();
        assertThat(cookie.getPath()).isEqualTo("/api/auth");
        assertThat(result.getResponse().getHeader("Set-Cookie")).contains("SameSite=Strict");
    }

    @Test
    void registerWithExistingEmailIsRejected() throws Exception {
        String email = randomEmail();
        register(email).andExpect(status().isCreated());

        register(email.toUpperCase())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));
    }

    @Test
    void registerWithInvalidDataReturnsFieldErrors() throws Exception {
        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"not-an-email","password":"short","fullName":""}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.length()").value(3));
    }

    @Test
    void loginWithWrongPasswordOrUnknownEmailReturnsSameError() throws Exception {
        String email = randomEmail();
        register(email);

        login(email, "wrong-password")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
        login(randomEmail(), PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
    }

    @Test
    void loginThenMeReturnsCurrentUser() throws Exception {
        String email = randomEmail();
        register(email);

        String accessToken = accessToken(login(email, PASSWORD).andExpect(status().isOk()).andReturn());

        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value(email));
    }

    @Test
    void protectedEndpointWithoutOrWithInvalidTokenReturns401Json() throws Exception {
        mvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer invalid.token.value"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void refreshRotatesTokenAndOldTokenCannotBeReused() throws Exception {
        MvcResult registered = registerAndLogin(randomEmail());
        Cookie first = registered.getResponse().getCookie("refresh_token");

        MvcResult refreshed = mvc.perform(post("/api/auth/refresh").cookie(first))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andReturn();
        Cookie second = refreshed.getResponse().getCookie("refresh_token");
        assertThat(second.getValue()).isNotEqualTo(first.getValue());

        mvc.perform(post("/api/auth/refresh").cookie(first))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/refresh").cookie(second))
                .andExpect(status().isOk());
    }

    @Test
    void refreshWithoutCookieReturns401() throws Exception {
        mvc.perform(post("/api/auth/refresh"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Refresh token is missing"));
    }

    @Test
    void logoutRevokesSessionAndClearsCookie() throws Exception {
        Cookie cookie = registerAndLogin(randomEmail()).getResponse().getCookie("refresh_token");

        MvcResult logout = mvc.perform(post("/api/auth/logout").cookie(cookie))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(logout.getResponse().getCookie("refresh_token").getMaxAge()).isZero();

        mvc.perform(post("/api/auth/refresh").cookie(cookie))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutWithExpiredBearerHeaderStillWorks() throws Exception {
        Cookie cookie = registerAndLogin(randomEmail()).getResponse().getCookie("refresh_token");

        mvc.perform(post("/api/auth/logout").cookie(cookie).header("Authorization", "Bearer expired.token.value"))
                .andExpect(status().isOk());
    }

    @Test
    void logoutAllRevokesEverySession() throws Exception {
        String email = randomEmail();
        Cookie sessionA = registerAndLogin(email).getResponse().getCookie("refresh_token");
        MvcResult loginB = login(email, PASSWORD).andReturn();
        Cookie sessionB = loginB.getResponse().getCookie("refresh_token");

        mvc.perform(post("/api/auth/logout-all").header("Authorization", "Bearer " + accessToken(loginB)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Logged out from 2 session(s)"));

        mvc.perform(post("/api/auth/refresh").cookie(sessionA)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/refresh").cookie(sessionB)).andExpect(status().isUnauthorized());
    }

    @Test
    void publicCatalogIsOpenButCreatingCategoryRequiresAdmin() throws Exception {
        mvc.perform(get("/api/categories")).andExpect(status().isOk());

        String body = "{\"name\":\"Test " + UUID.randomUUID() + "\"}";
        mvc.perform(post("/api/categories").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());

        String customerEmail = randomEmail();
        register(customerEmail);
        String customerToken = accessToken(login(customerEmail, PASSWORD).andReturn());
        mvc.perform(post("/api/categories").contentType(MediaType.APPLICATION_JSON).content(body)
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

        String adminEmail = randomEmail();
        User admin = new User();
        admin.setEmail(adminEmail);
        admin.setPasswordHash(passwordEncoder.encode(PASSWORD));
        admin.setFullName("Test Admin");
        admin.setRole(Role.ADMIN);
        userRepository.save(admin);
        String adminToken = accessToken(login(adminEmail, PASSWORD).andReturn());
        mvc.perform(post("/api/categories").contentType(MediaType.APPLICATION_JSON).content(body)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isCreated());
    }

    private org.springframework.test.web.servlet.ResultActions register(String email) throws Exception {
        return mvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email":"%s","password":"%s","fullName":"Test User"}
                        """.formatted(email, PASSWORD)));
    }

    private org.springframework.test.web.servlet.ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email":"%s","password":"%s"}
                        """.formatted(email, password)));
    }

    private MvcResult registerAndLogin(String email) throws Exception {
        register(email).andExpect(status().isCreated());
        return login(email, PASSWORD).andExpect(status().isOk()).andReturn();
    }

    private static String accessToken(MvcResult result) throws Exception {
        return JsonPath.read(result.getResponse().getContentAsString(), "$.data.accessToken");
    }

    private static String randomEmail() {
        return "user-" + UUID.randomUUID() + "@test.local";
    }
}
