package com.haizhou.enterprise.infrastructure.storage;

import com.haizhou.enterprise.domain.exception.DomainRuleException;
import com.haizhou.enterprise.domain.port.StorageProvider;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "haizhou.storage.type", havingValue = "local", matchIfMissing = true)
public class LocalStorageProvider implements StorageProvider {

  private final Path rootDir;

  public LocalStorageProvider(@Value("${haizhou.storage.local-root}") String localRoot) {
    this.rootDir = Path.of(localRoot).toAbsolutePath().normalize();
  }

  @Override
  public String store(String objectKey, InputStream content, String contentType, long sizeBytes) {
    Path target = resolveSafe(objectKey);
    try {
      Files.createDirectories(target.getParent());
      Files.copy(content, target, StandardCopyOption.REPLACE_EXISTING);
      return objectKey;
    } catch (IOException ex) {
      throw new IllegalStateException("本地附件写入失败: " + objectKey, ex);
    }
  }

  @Override
  public byte[] load(String objectKey) {
    Path target = resolveSafe(objectKey);
    if (!Files.exists(target)) {
      throw new DomainRuleException("E-4041", 404, "附件不存在");
    }
    try {
      return Files.readAllBytes(target);
    } catch (IOException ex) {
      throw new IllegalStateException("本地附件读取失败: " + objectKey, ex);
    }
  }

  private Path resolveSafe(String objectKey) {
    if (objectKey == null || objectKey.isBlank()) {
      throw new DomainRuleException("E-4001", 400, "存储路径不能为空");
    }
    Path resolved = rootDir.resolve(objectKey).normalize();
    if (!resolved.startsWith(rootDir)) {
      throw new DomainRuleException("E-4001", 400, "非法的存储路径");
    }
    return resolved;
  }
}
