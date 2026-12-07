package com.ecommerce.common.storage;

public interface StorageService {

    String store(String folder, String filename, byte[] content);
}
