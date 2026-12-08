package com.ecommerce.media.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.media.dto.UploadResponse;
import com.ecommerce.media.service.ImageUploadService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@Tag(name = "Admin - Uploads")
@RequestMapping("/api/admin/uploads")
@RequiredArgsConstructor
public class MediaController {

    private final ImageUploadService imageUploadService;

    @Operation(summary = "Upload up to 10 images (JPEG, PNG, WEBP, max 5MB each)")
    @PostMapping(path = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<UploadResponse> uploadImages(@RequestPart("files") List<MultipartFile> files) {
        return ApiResponse.ok(new UploadResponse(imageUploadService.storeImages(files)));
    }
}
