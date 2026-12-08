package com.ecommerce.media.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.media.dto.ImageCleanupResponse;
import com.ecommerce.media.service.ImageCleanupService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/uploads")
@RequiredArgsConstructor
public class AdminMediaCleanupController {

    private final ImageCleanupService imageCleanupService;

    @PostMapping("/cleanup")
    public ApiResponse<ImageCleanupResponse> cleanup(
            @RequestParam(defaultValue = "true") boolean dryRun,
            @RequestParam(defaultValue = "24") int olderThanHours) {
        ImageCleanupResponse result = imageCleanupService.cleanup(dryRun, olderThanHours);
        return ApiResponse.ok(result, dryRun ? "Dry run, nothing deleted" : "Deleted " + result.deleted() + " files");
    }
}
