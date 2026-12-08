package com.ecommerce.user;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ProfileFlowTest {

    private static final String PASSWORD = "password123";
    private static final String NEW_PASSWORD = "new-password-456";

    @Autowired
    private MockMvc mvc;

    private String email;

    @BeforeEach
    void setUp() throws Exception {
        email = "user-" + UUID.randomUUID() + "@test.local";
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\",\"fullName\":\"Old Name\"}".formatted(email, PASSWORD)))
                .andExpect(status().isCreated());
    }

    @Test
    void updateProfileChangesNameAndPhone() throws Exception {
        String token = token(login(PASSWORD).andReturn());

        updateProfile(token, "  Nguyễn Văn A  ", "0912345678")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Profile updated"))
                .andExpect(jsonPath("$.data.fullName").value("Nguyễn Văn A"))
                .andExpect(jsonPath("$.data.phone").value("0912345678"))
                .andExpect(jsonPath("$.data.email").value(email));
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.data.fullName").value("Nguyễn Văn A"));

        updateProfile(token, "Nguyễn Văn A", "")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.phone").doesNotExist());
        updateProfile(token, "Nguyễn Văn A", "123")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("phone"));
        updateProfile(token, " ", null)
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/users/me").contentType(MediaType.APPLICATION_JSON).content("{\"fullName\":\"X\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void changePasswordValidatesCurrentPassword() throws Exception {
        String token = token(login(PASSWORD).andReturn());

        changePassword(token, "wrong-password", NEW_PASSWORD)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Current password is incorrect"));
        changePassword(token, PASSWORD, PASSWORD)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("New password must be different from the current password"));
        changePassword(token, PASSWORD, "short")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("newPassword"));
        login(PASSWORD).andExpect(status().isOk());
    }

    @Test
    void changePasswordSignsOutOtherSessionsButKeepsCurrentOne() throws Exception {
        MvcResult current = login(PASSWORD).andReturn();
        MvcResult other = login(PASSWORD).andReturn();
        MvcResult third = login(PASSWORD).andReturn();

        changePassword(token(current), PASSWORD, NEW_PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password changed, other sessions have been signed out"))
                .andExpect(jsonPath("$.data.signedOutSessions").value(2));

        login(PASSWORD).andExpect(status().isUnauthorized());
        login(NEW_PASSWORD).andExpect(status().isOk());

        refresh(cookie(other)).andExpect(status().isUnauthorized());
        refresh(cookie(third)).andExpect(status().isUnauthorized());
        refresh(cookie(current)).andExpect(status().isOk());
    }

    private ResultActions login(String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password)));
    }

    private ResultActions refresh(Cookie cookie) throws Exception {
        return mvc.perform(post("/api/auth/refresh").cookie(cookie));
    }

    private ResultActions updateProfile(String token, String fullName, String phone) throws Exception {
        String body = phone == null ? "{\"fullName\":\"%s\"}".formatted(fullName)
                : "{\"fullName\":\"%s\",\"phone\":\"%s\"}".formatted(fullName, phone);
        return mvc.perform(put("/api/users/me").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions changePassword(String token, String current, String next) throws Exception {
        return mvc.perform(post("/api/users/me/password").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"currentPassword\":\"%s\",\"newPassword\":\"%s\"}".formatted(current, next)));
    }

    private static String token(MvcResult result) throws Exception {
        return JsonPath.read(result.getResponse().getContentAsString(), "$.data.accessToken");
    }

    private static Cookie cookie(MvcResult result) {
        return result.getResponse().getCookie("refresh_token");
    }
}
