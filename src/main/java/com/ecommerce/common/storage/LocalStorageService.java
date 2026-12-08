package com.ecommerce.common.storage;

import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.attribute.BasicFileAttributes;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;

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
        Path target = resolve(folder + "/" + filename);
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, content);
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot store file " + target, e);
        }
        return publicPath + "/" + folder + "/" + filename;
    }

    @Override
    public List<StoredFile> list(String folder) {
        Path dir = resolve(folder);
        if (!Files.isDirectory(dir)) {
            return List.of();
        }
        List<StoredFile> files = new ArrayList<>();
        try (Stream<Path> paths = Files.walk(dir)) {
            for (Path path : paths.filter(Files::isRegularFile).toList()) {
                BasicFileAttributes attrs = Files.readAttributes(path, BasicFileAttributes.class);
                String relative = root.relativize(path).toString().replace('\\', '/');
                files.add(new StoredFile(publicPath + "/" + relative, attrs.size(), attrs.lastModifiedTime().toInstant()));
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot list storage folder " + dir, e);
        }
        return files;
    }

    @Override
    public boolean delete(String publicUrl) {
        String prefix = publicPath + "/";
        if (publicUrl == null || !publicUrl.startsWith(prefix)) {
            return false;
        }
        try {
            return Files.deleteIfExists(resolve(publicUrl.substring(prefix.length())));
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot delete file " + publicUrl, e);
        }
    }

    private Path resolve(String relative) {
        Path target = root.resolve(relative).normalize();
        if (!target.startsWith(root) || target.equals(root)) {
            throw new IllegalArgumentException("Invalid storage path");
        }
        return target;
    }

    public Path root() {
        return root;
    }
}
