package com.ecommerce.user.dto.admin;

import java.time.Instant;

public record CustomerSummaryResponse(
        Long id,
        String email,
        String fullName,
        String phone,
        boolean emailVerified,
        boolean locked,
        Instant lockedAt,
        long orderCount,
        long deliveredSpent,
        Instant createdAt
) {
}
