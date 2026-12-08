package com.ecommerce.common.storage;

import java.util.List;

public interface StorageService {

    String store(String folder, String filename, byte[] content);

    List<StoredFile> list(String folder);

    boolean delete(String publicUrl);
}
