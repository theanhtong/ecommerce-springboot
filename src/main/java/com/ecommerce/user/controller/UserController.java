package com.ecommerce.user.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.user.dto.ChangePasswordRequest;
import com.ecommerce.user.dto.ChangePasswordResponse;
import com.ecommerce.user.dto.UpdateProfileRequest;
import com.ecommerce.user.dto.UserResponse;
import com.ecommerce.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@Tag(name = "Profile")
@RequestMapping("/api/users/me")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @Operation(summary = "Update full name and phone")
    @PutMapping
    public ApiResponse<UserResponse> updateProfile(@AuthenticationPrincipal Jwt jwt,
                                                   @Valid @RequestBody UpdateProfileRequest request) {
        return ApiResponse.ok(userService.updateProfile(Long.valueOf(jwt.getSubject()), request), "Profile updated");
    }

    @Operation(summary = "Change password and sign out other sessions")
    @PostMapping("/password")
    public ApiResponse<ChangePasswordResponse> changePassword(@AuthenticationPrincipal Jwt jwt,
                                                              @Valid @RequestBody ChangePasswordRequest request) {
        ChangePasswordResponse result = userService.changePassword(Long.valueOf(jwt.getSubject()),
                UUID.fromString(jwt.getClaimAsString("sid")), request);
        return ApiResponse.ok(result, "Password changed, other sessions have been signed out");
    }
}
