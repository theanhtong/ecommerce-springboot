package com.ecommerce.auth.repository;

import com.ecommerce.auth.entity.Session;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface SessionRepository extends JpaRepository<Session, UUID> {

    Optional<Session> findByRefreshTokenHash(String refreshTokenHash);

    boolean existsByIdAndRevokedAtIsNullAndExpiresAtAfter(UUID id, Instant now);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update Session s set s.revokedAt = :now where s.user.id = :userId and s.revokedAt is null")
    int revokeAllByUserId(@Param("userId") Long userId, @Param("now") Instant now);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update Session s set s.revokedAt = :now where s.user.id = :userId and s.revokedAt is null and s.id <> :keepId")
    int revokeAllByUserIdExcept(@Param("userId") Long userId, @Param("keepId") UUID keepId, @Param("now") Instant now);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from Session s where s.expiresAt < :before or s.revokedAt < :before")
    int deleteExpiredOrRevokedBefore(@Param("before") Instant before);
}
