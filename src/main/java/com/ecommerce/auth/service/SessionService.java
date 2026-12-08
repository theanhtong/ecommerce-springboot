package com.ecommerce.auth.service;

import com.ecommerce.auth.config.AuthProperties;
import com.ecommerce.auth.entity.Session;
import com.ecommerce.auth.repository.SessionRepository;
import com.ecommerce.common.exception.UnauthorizedException;
import com.ecommerce.user.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class SessionService {

    private static final int USER_AGENT_MAX_LENGTH = 500;
    private static final Duration CLEANUP_RETENTION = Duration.ofDays(7);

    private final SessionRepository sessionRepository;
    private final RefreshTokenGenerator refreshTokenGenerator;
    private final AuthProperties authProperties;

    @Transactional
    public IssuedSession create(User user, String userAgent, String ipAddress) {
        String rawToken = refreshTokenGenerator.generate();
        Instant now = Instant.now();
        Session session = new Session();
        session.setUser(user);
        session.setRefreshTokenHash(refreshTokenGenerator.hash(rawToken));
        session.setUserAgent(truncate(userAgent));
        session.setIpAddress(ipAddress);
        session.setLastUsedAt(now);
        session.setExpiresAt(now.plus(authProperties.refreshTokenTtl()));
        return new IssuedSession(sessionRepository.save(session), rawToken);
    }

    @Transactional
    public IssuedSession rotate(String rawToken) {
        Session session = sessionRepository.findByRefreshTokenHash(refreshTokenGenerator.hash(rawToken))
                .filter(Session::isActive)
                .orElseThrow(() -> new UnauthorizedException("Invalid or expired refresh token"));
        String newRawToken = refreshTokenGenerator.generate();
        Instant now = Instant.now();
        session.setRefreshTokenHash(refreshTokenGenerator.hash(newRawToken));
        session.setLastUsedAt(now);
        session.setExpiresAt(now.plus(authProperties.refreshTokenTtl()));
        return new IssuedSession(session, newRawToken);
    }

    @Transactional
    public void revoke(String rawToken) {
        sessionRepository.findByRefreshTokenHash(refreshTokenGenerator.hash(rawToken))
                .filter(session -> session.getRevokedAt() == null)
                .ifPresent(session -> session.setRevokedAt(Instant.now()));
    }

    @Transactional
    public int revokeAll(Long userId) {
        return sessionRepository.revokeAllByUserId(userId, Instant.now());
    }

    @Transactional
    public int revokeOthers(Long userId, UUID keepSessionId) {
        return sessionRepository.revokeAllByUserIdExcept(userId, keepSessionId, Instant.now());
    }

    @Scheduled(cron = "0 0 3 * * *")
    @Transactional
    public void cleanup() {
        int deleted = sessionRepository.deleteExpiredOrRevokedBefore(Instant.now().minus(CLEANUP_RETENTION));
        log.info("Session cleanup removed {} expired or revoked sessions", deleted);
    }

    private String truncate(String value) {
        if (value == null) {
            return null;
        }
        return value.length() > USER_AGENT_MAX_LENGTH ? value.substring(0, USER_AGENT_MAX_LENGTH) : value;
    }

    public record IssuedSession(Session session, String rawRefreshToken) {
    }
}
