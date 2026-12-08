package com.ecommerce.common.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.tags.Tag;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springdoc.core.customizers.OperationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Configuration
public class OpenApiConfig {

    private static final String BEARER = "bearerAuth";

    private static final Set<String> PUBLIC_AUTH_POSTS = Set.of(
            "/api/auth/register", "/api/auth/login", "/api/auth/refresh", "/api/auth/logout",
            "/api/auth/forgot-password", "/api/auth/reset-password", "/api/auth/verify-email",
            "/api/payments/sepay/webhook");

    private static final List<String> PUBLIC_GET_PREFIXES = List.of("/api/categories", "/api/items");

    private static final Map<String, String> TAGS = new LinkedHashMap<>();

    static {
        TAGS.put("Auth", "Register, login, tokens and account emails");
        TAGS.put("Profile", "Current user's profile and password");
        TAGS.put("Categories", "Category list for the storefront, writes are admin only");
        TAGS.put("Items", "Storefront catalog of active items");
        TAGS.put("Cart", "Customer cart with live stock status");
        TAGS.put("Addresses", "Customer address book");
        TAGS.put("Orders", "Customer checkout and order history");
        TAGS.put("Payments", "Payment gateway webhooks");
        TAGS.put("Admin - Items", "Manage items, models and stock");
        TAGS.put("Admin - Orders", "Manage orders");
        TAGS.put("Admin - Customers", "Customer list and account locking");
        TAGS.put("Admin - Payments", "Received bank transfers and manual matching");
        TAGS.put("Admin - Stats", "Sales and stock reports");
        TAGS.put("Admin - Uploads", "Image uploads and cleanup");
    }

    private static final String DESCRIPTION = """
            REST API of the clothing shop.

            **Authentication**
            1. `POST /api/auth/login` returns `data.accessToken` (valid 15 minutes) and sets an HttpOnly `refresh_token` cookie.
            2. Click **Authorize** and paste the access token.
            3. When it expires, call `POST /api/auth/refresh` (the browser sends the cookie) to get a new one.

            **Response envelope**
            Every response is `{ "success", "message", "data" }`. Errors are
            `{ "success": false, "message", "code", "errors": [{ "field", "message" }] }` with codes
            `BAD_REQUEST`, `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`,
            `TOO_MANY_REQUESTS` (with a `Retry-After` header) and `INTERNAL_ERROR`.

            **Money** is in VND as whole numbers. **Times** are ISO-8601 in UTC.
            """;

    @Bean
    public OpenAPI shopOpenApi() {
        return new OpenAPI()
                .info(new Info().title("Ecommerce Shop API").version("v1").description(DESCRIPTION))
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")
                        .description("Access token from POST /api/auth/login")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER))
                .tags(TAGS.entrySet().stream()
                        .map(e -> new Tag().name(e.getKey()).description(e.getValue()))
                        .toList());
    }

    @Bean
    public OpenApiCustomizer publicEndpointsCustomizer() {
        return openApi -> {
            if (openApi.getPaths() == null) {
                return;
            }
            openApi.getPaths().forEach((path, item) -> {
                markPublic(item.getPost(), PUBLIC_AUTH_POSTS.contains(path));
                markPublic(item.getGet(), PUBLIC_GET_PREFIXES.stream().anyMatch(path::startsWith));
            });
        };
    }

    @Bean
    public OperationCustomizer readableOperationIds() {
        return (operation, handlerMethod) -> {
            String controller = handlerMethod.getBeanType().getSimpleName().replaceFirst("Controller$", "");
            String method = handlerMethod.getMethod().getName();
            operation.setOperationId(Character.toLowerCase(controller.charAt(0)) + controller.substring(1)
                    + Character.toUpperCase(method.charAt(0)) + method.substring(1));
            return operation;
        };
    }

    private static void markPublic(Operation operation, boolean isPublic) {
        if (operation != null && isPublic) {
            operation.setSecurity(List.of());
        }
    }
}
