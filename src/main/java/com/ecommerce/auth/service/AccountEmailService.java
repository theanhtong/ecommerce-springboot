package com.ecommerce.auth.service;

import com.ecommerce.auth.entity.UserToken;
import com.ecommerce.auth.entity.UserTokenType;
import com.ecommerce.auth.repository.UserTokenRepository;
import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.notification.config.MailProperties;
import com.ecommerce.notification.event.EmailRequestedEvent;
import com.ecommerce.notification.service.EmailMessage;
import com.ecommerce.user.entity.User;
import com.ecommerce.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AccountEmailService {

    static final Duration RESET_TTL = Duration.ofMinutes(30);
    static final Duration VERIFY_TTL = Duration.ofHours(24);
    static final Duration RESEND_COOLDOWN = Duration.ofSeconds(60);

    private static final String INVALID_RESET = "Reset link is invalid or has expired";
    private static final String INVALID_VERIFY = "Verification link is invalid or has expired";

    private final UserRepository userRepository;
    private final UserTokenRepository tokenRepository;
    private final RefreshTokenGenerator tokenGenerator;
    private final PasswordEncoder passwordEncoder;
    private final SessionService sessionService;
    private final ApplicationEventPublisher publisher;
    private final MailProperties mailProperties;

    @Transactional
    public void forgotPassword(String email) {
        Optional<User> found = userRepository.findByEmail(email.trim().toLowerCase(Locale.ROOT));
        if (found.isEmpty() || found.get().isLocked()) {
            return;
        }
        User user = found.get();
        if (recentlyIssued(user, UserTokenType.PASSWORD_RESET)) {
            return;
        }
        String raw = issue(user, UserTokenType.PASSWORD_RESET, RESET_TTL);
        String link = mailProperties.link("/reset-password?token=" + raw);
        publish(user, "Reset your password", """
                Hi %s,

                We received a request to reset your password. Open the link below to choose a new one:
                %s

                This link expires in 30 minutes and can be used once. If you did not request it, you can ignore this email.
                """.formatted(user.getFullName(), link));
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        UserToken token = usableToken(rawToken, UserTokenType.PASSWORD_RESET, INVALID_RESET);
        User user = token.getUser();
        if (user.isLocked()) {
            throw new BadRequestException(INVALID_RESET);
        }
        Instant now = Instant.now();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        if (user.getEmailVerifiedAt() == null) {
            user.setEmailVerifiedAt(now);
        }
        userRepository.saveAndFlush(user);
        Long userId = user.getId();
        tokenRepository.invalidateAll(userId, UserTokenType.PASSWORD_RESET, now);
        sessionService.revokeAll(userId);
    }

    @Transactional
    public void sendVerification(Long userId) {
        User user = userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found"));
        if (user.getEmailVerifiedAt() != null) {
            throw new BusinessException("Email is already verified");
        }
        if (recentlyIssued(user, UserTokenType.EMAIL_VERIFICATION)) {
            throw new BusinessException("Please wait a minute before requesting another verification email");
        }
        issueVerification(user);
    }

    @Transactional
    public void issueVerification(User user) {
        String raw = issue(user, UserTokenType.EMAIL_VERIFICATION, VERIFY_TTL);
        String link = mailProperties.link("/verify-email?token=" + raw);
        publish(user, "Verify your email address", """
                Hi %s,

                Please confirm your email address by opening the link below:
                %s

                This link expires in 24 hours.
                """.formatted(user.getFullName(), link));
    }

    @Transactional
    public void verifyEmail(String rawToken) {
        UserToken token = usableToken(rawToken, UserTokenType.EMAIL_VERIFICATION, INVALID_VERIFY);
        User user = token.getUser();
        Instant now = Instant.now();
        if (user.getEmailVerifiedAt() == null) {
            user.setEmailVerifiedAt(now);
            userRepository.saveAndFlush(user);
        }
        tokenRepository.invalidateAll(user.getId(), UserTokenType.EMAIL_VERIFICATION, now);
    }

    @Scheduled(cron = "0 15 3 * * *")
    @Transactional
    public void cleanup() {
        int deleted = tokenRepository.deleteStale(Instant.now().minus(Duration.ofDays(7)));
        log.info("User token cleanup removed {} stale tokens", deleted);
    }

    private boolean recentlyIssued(User user, UserTokenType type) {
        return tokenRepository.existsByUserIdAndTypeAndCreatedAtAfter(user.getId(), type,
                Instant.now().minus(RESEND_COOLDOWN));
    }

    private String issue(User user, UserTokenType type, Duration ttl) {
        Instant now = Instant.now();
        tokenRepository.invalidateAll(user.getId(), type, now);
        String raw = tokenGenerator.generate();
        UserToken token = new UserToken();
        token.setUser(userRepository.getReferenceById(user.getId()));
        token.setType(type);
        token.setTokenHash(tokenGenerator.hash(raw));
        token.setExpiresAt(now.plus(ttl));
        tokenRepository.saveAndFlush(token);
        return raw;
    }

    private UserToken usableToken(String rawToken, UserTokenType type, String error) {
        UserToken token = tokenRepository.findByTokenHashAndType(tokenGenerator.hash(rawToken.trim()), type)
                .orElseThrow(() -> new BadRequestException(error));
        Instant now = Instant.now();
        if (!token.isUsable(now)) {
            throw new BadRequestException(error);
        }
        token.setUsedAt(now);
        tokenRepository.saveAndFlush(token);
        return token;
    }

    private void publish(User user, String subject, String body) {
        publisher.publishEvent(new EmailRequestedEvent(new EmailMessage(user.getEmail(), subject, body)));
    }
}
