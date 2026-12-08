package com.haizhou.enterprise.domain.port;

import java.io.InputStream;

public interface StorageProvider {

  String store(String objectKey, InputStream content, String contentType, long sizeBytes);

  byte[] load(String objectKey);
}
