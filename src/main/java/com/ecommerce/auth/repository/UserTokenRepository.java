package com.ecommerce.auth.repository;

import com.ecommerce.auth.entity.UserToken;
import com.ecommerce.auth.entity.UserTokenType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface UserTokenRepository extends JpaRepository<UserToken, Long> {

    @EntityGraph(attributePaths = "user")
    Optional<UserToken> findByTokenHashAndType(String tokenHash, UserTokenType type);

    boolean existsByUserIdAndTypeAndCreatedAtAfter(Long userId, UserTokenType type, Instant after);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update UserToken t set t.usedAt = :now where t.user.id = :userId and t.type = :type and t.usedAt is null")
    int invalidateAll(@Param("userId") Long userId, @Param("type") UserTokenType type, @Param("now") Instant now);

    @Modifying
    @Query("delete from UserToken t where t.expiresAt < :before or t.usedAt < :before")
    int deleteStale(@Param("before") Instant before);
}
