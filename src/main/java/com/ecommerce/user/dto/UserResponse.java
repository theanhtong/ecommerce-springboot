package com.ecommerce.user.dto;

import com.ecommerce.user.entity.Role;
import com.ecommerce.user.entity.User;

public record UserResponse(Long id, String email, String fullName, String phone, Role role, boolean emailVerified) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getEmail(), user.getFullName(), user.getPhone(), user.getRole(),
                user.getEmailVerifiedAt() != null);
    }
}
