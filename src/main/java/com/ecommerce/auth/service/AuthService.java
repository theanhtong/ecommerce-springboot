package com.ecommerce.auth.service;

import com.ecommerce.auth.dto.AuthResponse;
import com.ecommerce.auth.dto.LoginRequest;
import com.ecommerce.auth.dto.RegisterRequest;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ForbiddenException;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.common.exception.UnauthorizedException;
import com.ecommerce.user.dto.UserResponse;
import com.ecommerce.user.entity.Role;
import com.ecommerce.user.entity.User;
import com.ecommerce.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Optional;

@Service
public class AuthService {

    private static final String INVALID_CREDENTIALS = "Invalid email or password";
    private static final String ACCOUNT_LOCKED = "Account is locked, please contact the shop";
    private static final String EMAIL_NOT_VERIFIED = "Please verify your email before logging in";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final SessionService sessionService;
    private final TokenService tokenService;
    private final AccountEmailService accountEmailService;
    private final String dummyPasswordHash;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       SessionService sessionService, TokenService tokenService,
                       AccountEmailService accountEmailService) {
        this.accountEmailService = accountEmailService;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.sessionService = sessionService;
        this.tokenService = tokenService;
        this.dummyPasswordHash = passwordEncoder.encode("dummy-password-for-timing-protection");
    }

    @Transactional
    public void register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new BusinessException("Email is already registered");
        }
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setFullName(request.fullName().trim());
        user.setPhone(blankToNull(request.phone()));
        user.setRole(Role.CUSTOMER);
        userRepository.saveAndFlush(user);
        accountEmailService.issueVerification(user);
    }

    @Transactional
    public AuthResult login(LoginRequest request, ClientInfo client) {
        Optional<User> user = userRepository.findByEmail(normalizeEmail(request.email()));
        String hash = user.map(User::getPasswordHash).orElse(dummyPasswordHash);
        boolean matches = passwordEncoder.matches(request.password(), hash);
        if (user.isEmpty() || !matches) {
            throw new UnauthorizedException(INVALID_CREDENTIALS);
        }
        if (user.get().isLocked()) {
            throw new ForbiddenException(ACCOUNT_LOCKED);
        }
        ensureVerified(user.get());
        return startSession(user.get(), client);
    }

    @Transactional
    public AuthResult refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new UnauthorizedException("Refresh token is missing");
        }
        SessionService.IssuedSession issued = sessionService.rotate(rawRefreshToken);
        if (issued.session().getUser().isLocked()) {
            throw new ForbiddenException(ACCOUNT_LOCKED);
        }
        ensureVerified(issued.session().getUser());
        return toResult(issued.session().getUser(), issued);
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken != null && !rawRefreshToken.isBlank()) {
            sessionService.revoke(rawRefreshToken);
        }
    }

    @Transactional
    public int logoutAll(Long userId) {
        return sessionService.revokeAll(userId);
    }

    @Transactional(readOnly = true)
    public UserResponse me(Long userId) {
        return userRepository.findById(userId)
                .map(UserResponse::from)
                .orElseThrow(() -> new NotFoundException("User not found"));
    }

    @Transactional
    public AuthResult startSessionAfterVerification(User user, ClientInfo client) {
        return user.isLocked() ? null : startSession(user, client);
    }

    private AuthResult startSession(User user, ClientInfo client) {
        SessionService.IssuedSession issued = sessionService.create(user, client.userAgent(), client.ipAddress());
        return toResult(user, issued);
    }

    private AuthResult toResult(User user, SessionService.IssuedSession issued) {
        TokenService.AccessToken accessToken = tokenService.issueAccessToken(user, issued.session().getId());
        AuthResponse body = AuthResponse.bearer(accessToken.value(), accessToken.expiresAt(), UserResponse.from(user));
        return new AuthResult(body, issued.rawRefreshToken());
    }

    private static void ensureVerified(User user) {
        if (user.getRole() == Role.CUSTOMER && user.getEmailVerifiedAt() == null) {
            throw new ForbiddenException(EMAIL_NOT_VERIFIED);
        }
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public record ClientInfo(String userAgent, String ipAddress) {
    }

    public record AuthResult(AuthResponse body, String refreshToken) {
    }
}
