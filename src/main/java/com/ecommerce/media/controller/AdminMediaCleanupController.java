package com.ecommerce.media.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.media.dto.ImageCleanupResponse;
import com.ecommerce.media.service.ImageCleanupService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Admin - Uploads")
@RequestMapping("/api/admin/uploads")
@RequiredArgsConstructor
public class AdminMediaCleanupController {

    private final ImageCleanupService imageCleanupService;

    @Operation(summary = "Find or delete uploaded images that nothing references")
    @PostMapping("/cleanup")
    public ApiResponse<ImageCleanupResponse> cleanup(
            @RequestParam(defaultValue = "true") boolean dryRun,
            @RequestParam(defaultValue = "24") int olderThanHours) {
        ImageCleanupResponse result = imageCleanupService.cleanup(dryRun, olderThanHours);
        return ApiResponse.ok(result, dryRun ? "Dry run, nothing deleted" : "Deleted " + result.deleted() + " files");
    }
}
