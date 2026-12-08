package com.haizhou.tourist.interfaces.rest;

import com.haizhou.tourist.application.service.AuthAppService;
import com.haizhou.tourist.interfaces.dto.SendSmsCodeReq;
import com.haizhou.tourist.interfaces.dto.VerifySmsCodeReq;
import com.haizhou.tourist.interfaces.vo.Result;
import com.haizhou.tourist.interfaces.vo.SmsCodeRespVO;
import com.haizhou.tourist.interfaces.vo.VerifyTokenRespVO;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/tourist/auth")
public class AuthController {

  private final AuthAppService authAppService;

  public AuthController(AuthAppService authAppService) {
    this.authAppService = authAppService;
  }

  @PostMapping("/sms-code")
  public Result<SmsCodeRespVO> sendSmsCode(@Valid @RequestBody SendSmsCodeReq req) {
    return Result.ok(authAppService.sendSmsCode(req));
  }

  @PostMapping("/verify")
  public Result<VerifyTokenRespVO> verifySmsCode(@Valid @RequestBody VerifySmsCodeReq req) {
    return Result.ok(authAppService.verifySmsCode(req));
  }
}
