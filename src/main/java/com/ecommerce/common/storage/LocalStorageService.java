package com.ecommerce.common.storage;

import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Service
public class LocalStorageService implements StorageService {

    private final Path root;
    private final String publicPath;

    public LocalStorageService(StorageProperties properties) {
        this.root = Paths.get(properties.localDir()).toAbsolutePath().normalize();
        this.publicPath = properties.publicPath();
        try {
            Files.createDirectories(root);
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot create storage directory " + root, e);
        }
    }

    @Override
    public String store(String folder, String filename, byte[] content) {
        Path target = root.resolve(folder).resolve(filename).normalize();
        if (!target.startsWith(root)) {
            throw new IllegalArgumentException("Invalid storage path");
        }
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, content);
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot store file " + target, e);
        }
        return publicPath + "/" + folder + "/" + filename;
    }

    public Path root() {
        return root;
    }
}
