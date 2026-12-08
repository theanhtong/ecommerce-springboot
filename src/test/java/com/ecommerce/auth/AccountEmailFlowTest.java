package com.ecommerce.auth;

import com.ecommerce.notification.event.EmailRequestedEvent;
import com.ecommerce.notification.service.EmailMessage;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@RecordApplicationEvents
class AccountEmailFlowTest {

    private static final String PASSWORD = "password123";
    private static final String NEW_PASSWORD = "brand-new-pass-789";
    private static final Pattern TOKEN = Pattern.compile("token=([A-Za-z0-9_-]+)");

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ApplicationEvents events;

    private String email;

    @BeforeEach
    void setUp() throws Exception {
        email = "mail-" + UUID.randomUUID() + "@test.local";
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\",\"fullName\":\"Mail User\"}".formatted(email, PASSWORD)))
                .andExpect(status().isCreated());
    }

    @Test
    void registerSendsVerificationEmailAndTokenVerifiesOnce() throws Exception {
        EmailMessage mail = lastMailTo(email);
        assertThat(mail.subject()).isEqualTo("Verify your email address");
        assertThat(mail.body()).contains("/verify-email?token=");
        String token = token(mail);

        String accessToken = accessToken(login(PASSWORD).andReturn());
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + accessToken))
                .andExpect(jsonPath("$.data.emailVerified").value(false));

        verify(token).andExpect(status().isOk()).andExpect(jsonPath("$.message").value("Email verified successfully"));
        verify(token).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Verification link is invalid or has expired"));
        verify("not-a-real-token").andExpect(status().isBadRequest());

        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + accessToken))
                .andExpect(jsonPath("$.data.emailVerified").value(true));
        mvc.perform(post("/api/auth/resend-verification").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Email is already verified"));
    }

    @Test
    void resendVerificationIsRateLimitedAndRequiresLogin() throws Exception {
        String accessToken = accessToken(login(PASSWORD).andReturn());
        mvc.perform(post("/api/auth/resend-verification").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Please wait a minute before requesting another verification email"));
        mvc.perform(post("/api/auth/resend-verification")).andExpect(status().isUnauthorized());
    }

    @Test
    void forgotPasswordResetsPasswordAndRevokesSessions() throws Exception {
        MvcResult oldLogin = login(PASSWORD).andReturn();
        Cookie oldRefresh = oldLogin.getResponse().getCookie("refresh_token");
        String oldAccess = accessToken(oldLogin);

        forgot(email).andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("If the email is registered, a reset link has been sent"));
        EmailMessage mail = lastMailTo(email);
        assertThat(mail.subject()).isEqualTo("Reset your password");
        String token = token(mail);

        long before = mailsTo(email).size();
        forgot(email).andExpect(status().isOk());
        assertThat(mailsTo(email)).hasSize((int) before);

        reset(token, "short").andExpect(status().isBadRequest());
        reset(token, NEW_PASSWORD).andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password has been reset, please log in again"));
        reset(token, NEW_PASSWORD).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Reset link is invalid or has expired"));

        mvc.perform(post("/api/auth/refresh").cookie(oldRefresh)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + oldAccess)).andExpect(status().isUnauthorized());
        login(PASSWORD).andExpect(status().isUnauthorized());
        String access = accessToken(login(NEW_PASSWORD).andExpect(status().isOk()).andReturn());
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + access))
                .andExpect(jsonPath("$.data.emailVerified").value(true));
    }

    @Test
    void forgotPasswordDoesNotRevealUnknownEmails() throws Exception {
        String unknown = "nobody-" + UUID.randomUUID() + "@test.local";
        forgot(unknown).andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("If the email is registered, a reset link has been sent"));
        assertThat(mailsTo(unknown)).isEmpty();
        forgot("not-an-email").andExpect(status().isBadRequest());
    }

    private List<EmailMessage> mailsTo(String to) {
        return events.stream(EmailRequestedEvent.class).map(EmailRequestedEvent::message)
                .filter(m -> m.to().equals(to)).toList();
    }

    private EmailMessage lastMailTo(String to) {
        List<EmailMessage> mails = mailsTo(to);
        assertThat(mails).isNotEmpty();
        return mails.getLast();
    }

    private static String token(EmailMessage mail) {
        Matcher matcher = TOKEN.matcher(mail.body());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private ResultActions verify(String token) throws Exception {
        return mvc.perform(post("/api/auth/verify-email").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"%s\"}".formatted(token)));
    }

    private ResultActions forgot(String address) throws Exception {
        return mvc.perform(post("/api/auth/forgot-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\"}".formatted(address)));
    }

    private ResultActions reset(String token, String password) throws Exception {
        return mvc.perform(post("/api/auth/reset-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"%s\",\"newPassword\":\"%s\"}".formatted(token, password)));
    }

    private ResultActions login(String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password)));
    }

    private static String accessToken(MvcResult result) throws Exception {
        return JsonPath.read(result.getResponse().getContentAsString(), "$.data.accessToken");
    }
}
