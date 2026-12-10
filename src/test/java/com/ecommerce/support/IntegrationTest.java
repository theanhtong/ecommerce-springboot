package com.ecommerce.support;

import com.ecommerce.user.entity.Role;
import com.ecommerce.user.entity.User;
import com.ecommerce.user.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
public abstract class IntegrationTest {

    protected static final String PASSWORD = "password123";

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected UserRepository userRepository;

    @Autowired
    protected PasswordEncoder passwordEncoder;

    protected TestUser newUser(Role role) throws Exception {
        String email = createUser(role);
        Long id = userRepository.findByEmail(email).orElseThrow().getId();
        return new TestUser(id, email, tokenFor(email));
    }

    protected String loginAs(Role role) throws Exception {
        return newUser(role).token();
    }

    protected String createUser(Role role) {
        String email = role.name().toLowerCase(Locale.ROOT) + "-" + UUID.randomUUID() + "@test.local";
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(PASSWORD));
        user.setFullName("Test " + role.name());
        user.setRole(role);
        user.setEmailVerifiedAt(java.time.Instant.now());
        userRepository.save(user);
        return email;
    }

    protected void markVerified(String email) {
        userRepository.findByEmail(email).ifPresent(user -> {
            user.setEmailVerifiedAt(java.time.Instant.now());
            userRepository.save(user);
        });
    }

    protected String tokenFor(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, PASSWORD)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.accessToken");
    }

    protected static Long id(String json, String path) {
        return ((Number) JsonPath.read(json, path)).longValue();
    }

    protected static <T extends AbstractMockHttpServletRequestBuilder<?>> T as(String token, T builder) {
        builder.header("Authorization", "Bearer " + token);
        return builder;
    }

    public record TestUser(Long id, String email, String token) {
    }
}
