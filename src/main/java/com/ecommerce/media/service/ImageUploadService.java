package com.ecommerce.media.service;

import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.common.storage.StorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ImageUploadService {

    private static final int MAX_FILES = 10;
    private static final long MAX_FILE_BYTES = 5L * 1024 * 1024;

    private final StorageService storageService;

    public List<String> storeImages(List<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            throw new BadRequestException("No files uploaded");
        }
        if (files.size() > MAX_FILES) {
            throw new BadRequestException("At most " + MAX_FILES + " files can be uploaded at once");
        }

        List<ValidatedImage> images = new ArrayList<>();
        for (MultipartFile file : files) {
            images.add(validate(file));
        }

        YearMonth month = YearMonth.now(ZoneOffset.UTC);
        String folder = "images/%d/%02d".formatted(month.getYear(), month.getMonthValue());
        return images.stream()
                .map(image -> storageService.store(folder,
                        UUID.randomUUID() + "." + image.type().extension(), image.bytes()))
                .toList();
    }

    private ValidatedImage validate(MultipartFile file) {
        String name = file.getOriginalFilename() == null ? "file" : file.getOriginalFilename();
        if (file.isEmpty()) {
            throw new BadRequestException("File '" + name + "' is empty");
        }
        if (file.getSize() > MAX_FILE_BYTES) {
            throw new BadRequestException("File '" + name + "' exceeds 5MB");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        ImageType type = ImageType.detect(bytes)
                .orElseThrow(() -> new BadRequestException(
                        "File '" + name + "' is not a supported image (JPEG, PNG, WEBP)"));
        return new ValidatedImage(type, bytes);
    }

    private record ValidatedImage(ImageType type, byte[] bytes) {
    }
}
