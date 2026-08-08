package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.SendOtpRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.service.OtpService;

@RestController
@RequestMapping("/api/v1/otp")
@RequiredArgsConstructor
@Tag(name = "OTP API", description = "Quản lý OTP")
public class OtpController {

    private final OtpService otpService;

    @Operation(summary = "Gửi OTP đăng ký tài khoản")
    @PostMapping("/send")
    public ApiResponse<String> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        otpService.sendOtp(request.getEmail());
        return ApiResponse.<String>builder()
                .result("Gửi OTP thành công!")
                .build();
    }
}