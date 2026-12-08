package com.haizhou.admin.domain.port;

public interface EnterpriseTokenSigner {

  String sign(String caseNo);

  boolean verify(String token, String expectedCaseNo);
}
