package com.ecommerce.auth.controller;

import com.ecommerce.auth.dto.ResendVerificationRequest;
import com.ecommerce.user.entity.User;
import com.ecommerce.auth.config.AuthProperties;
import com.ecommerce.auth.dto.AuthResponse;
import com.ecommerce.auth.dto.ForgotPasswordRequest;
import com.ecommerce.auth.dto.LoginRequest;
import com.ecommerce.auth.dto.RegisterRequest;
import com.ecommerce.auth.dto.ResetPasswordRequest;
import com.ecommerce.auth.dto.VerifyEmailRequest;
import com.ecommerce.auth.service.AccountEmailService;
import com.ecommerce.auth.service.AuthService;
import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.user.dto.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Auth")
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final RefreshTokenCookie refreshTokenCookie;
    private final AccountEmailService accountEmailService;

    @Operation(summary = "Register a customer account and send a verification email")
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Void> register(@Valid @RequestBody RegisterRequest request) {
        authService.register(request);
        return ApiResponse.ok(null, "Registered successfully, please check your email to verify your account");
    }

    @Operation(summary = "Log in, returns an access token and sets the refresh_token cookie")
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request,
                                                           HttpServletRequest httpRequest) {
        AuthService.AuthResult result = authService.login(request, clientInfo(httpRequest));
        return withRefreshCookie(HttpStatus.OK, result, "Logged in successfully");
    }

    @Operation(summary = "Rotate the refresh_token cookie and issue a new access token")
    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(
            @CookieValue(name = AuthProperties.REFRESH_COOKIE_NAME, required = false) String refreshToken) {
        AuthService.AuthResult result = authService.refresh(refreshToken);
        return withRefreshCookie(HttpStatus.OK, result, null);
    }

    @Operation(summary = "Log out the current session and clear the refresh cookie")
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @CookieValue(name = AuthProperties.REFRESH_COOKIE_NAME, required = false) String refreshToken) {
        authService.logout(refreshToken);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshTokenCookie.clear())
                .body(ApiResponse.ok(null, "Logged out successfully"));
    }

    @Operation(summary = "Log out from every session of the current user")
    @PostMapping("/logout-all")
    public ResponseEntity<ApiResponse<Void>> logoutAll(@AuthenticationPrincipal Jwt jwt) {
        int revoked = authService.logoutAll(userId(jwt));
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshTokenCookie.clear())
                .body(ApiResponse.ok(null, "Logged out from " + revoked + " session(s)"));
    }

    @Operation(summary = "Send a password reset link if the email is registered")
    @PostMapping("/forgot-password")
    public ApiResponse<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        accountEmailService.forgotPassword(request.email());
        return ApiResponse.ok(null, "If the email is registered, a reset link has been sent");
    }

    @Operation(summary = "Set a new password with a reset token and revoke all sessions")
    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        accountEmailService.resetPassword(request.token(), request.newPassword());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshTokenCookie.clear())
                .body(ApiResponse.ok(null, "Password has been reset, please log in again"));
    }

    @Operation(summary = "Verify the email address with a token from the verification email and log the user in")
    @PostMapping("/verify-email")
    public ResponseEntity<ApiResponse<AuthResponse>> verifyEmail(@Valid @RequestBody VerifyEmailRequest request,
                                                                 HttpServletRequest httpRequest) {
        User user = accountEmailService.verifyEmail(request.token());
        AuthService.AuthResult result = authService.startSessionAfterVerification(user, clientInfo(httpRequest));
        if (result == null) {
            return ResponseEntity.ok(ApiResponse.ok(null, "Email verified successfully"));
        }
        return withRefreshCookie(HttpStatus.OK, result, "Email verified successfully");
    }

    @Operation(summary = "Send a new verification email if the account exists and is not verified yet")
    @PostMapping("/resend-verification")
    public ApiResponse<Void> resendVerification(@Valid @RequestBody ResendVerificationRequest request) {
        accountEmailService.resendVerification(request.email());
        return ApiResponse.ok(null, "If the account needs verification, a new email has been sent");
    }

    @Operation(summary = "Get the current user")
    @GetMapping("/me")
    public ApiResponse<UserResponse> me(@AuthenticationPrincipal Jwt jwt) {
        return ApiResponse.ok(authService.me(userId(jwt)));
    }

    private ResponseEntity<ApiResponse<AuthResponse>> withRefreshCookie(HttpStatus status,
                                                                        AuthService.AuthResult result,
                                                                        String message) {
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, refreshTokenCookie.create(result.refreshToken()))
                .body(ApiResponse.ok(result.body(), message));
    }

    private static AuthService.ClientInfo clientInfo(HttpServletRequest request) {
        return new AuthService.ClientInfo(request.getHeader(HttpHeaders.USER_AGENT), request.getRemoteAddr());
    }

    private static Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
