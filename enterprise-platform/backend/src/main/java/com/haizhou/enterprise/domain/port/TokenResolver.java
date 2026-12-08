package com.haizhou.enterprise.domain.port;

import java.util.Optional;

public interface TokenResolver {

  Optional<ResolvedScope> resolve(String token);

  record ResolvedScope(String token, String scopedCaseNo, boolean demoToken) {}
}
