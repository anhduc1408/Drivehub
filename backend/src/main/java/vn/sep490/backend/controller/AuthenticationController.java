package vn.sep490.backend.controller;

import com.nimbusds.jose.JOSEException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.sep490.backend.dto.request.AuthenticationRequest;
import vn.sep490.backend.dto.request.GoogleLoginRequest;
import vn.sep490.backend.dto.request.IntrospectRequest;
import vn.sep490.backend.dto.request.LogoutRequest;
import vn.sep490.backend.dto.request.RefreshRequest;
import vn.sep490.backend.dto.request.ForgotPasswordRequest;
import vn.sep490.backend.dto.request.ResetPasswordRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.AuthenticationResponse;
import vn.sep490.backend.dto.response.IntrospectResponse;
import vn.sep490.backend.service.AuthenticationService;

import jakarta.validation.Valid;
import java.text.ParseException;

@RestController
@RequestMapping("api/v1/auth")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
@Tag(name = "Authentication API", description = "API cho việc xác thực, cấp token, kiểm tra token và đăng xuất")
public class AuthenticationController {

    AuthenticationService authenticationService;

    @Operation(summary = "Đăng nhập", description = "Cấp phát Access Token và Refresh Token khi cung cấp email/mật khẩu đúng")
    @PostMapping("/token")
    ApiResponse<AuthenticationResponse> authenticate(@RequestBody AuthenticationRequest authenticationRequest) {
        var result = authenticationService.authenticate(authenticationRequest);
        return ApiResponse.<AuthenticationResponse>builder()
                .result(result)
                .build();
    }

    @Operation(summary = "Đăng nhập bằng Google", description = "Xác thực token Google và cấp phát Access Token / Refresh Token")
    @PostMapping("/google")
    ApiResponse<AuthenticationResponse> authenticateGoogle(@Valid @RequestBody GoogleLoginRequest request) {
        var result = authenticationService.authenticateGoogle(request);
        return ApiResponse.<AuthenticationResponse>builder()
                .result(result)
                .build();
    }

    @Operation(summary = "Kiểm tra Token", description = "Xác minh xem Access Token còn hiệu lực và có hợp lệ không")
    @PostMapping("/introspect")
    ApiResponse<IntrospectResponse> introspect(@RequestBody IntrospectRequest introspectRequest) {
        var result = authenticationService.introspect(introspectRequest);
        return ApiResponse.<IntrospectResponse>builder().result(result).build();
    }

    @Operation(summary = "Làm mới Token", description = "Dùng Refresh Token để lấy một Access Token mới")
    @PostMapping("/refresh")
    ApiResponse<AuthenticationResponse> refreshToken(@RequestBody RefreshRequest refreshRequest)
            throws ParseException, JOSEException {
        var result = authenticationService.refreshToken(refreshRequest);
        return ApiResponse.<AuthenticationResponse>builder().result(result).build();
    }

    @Operation(summary = "Quên mật khẩu", description = "Gửi email chứa link đặt lại mật khẩu")
    @PostMapping("/forgot-password")
    ApiResponse<String> forgotPassword(@RequestBody @Valid ForgotPasswordRequest request) {
        authenticationService.forgotPassword(request);
        return ApiResponse.<String>builder()
                .result("Vui lòng kiểm tra email để đặt lại mật khẩu")
                .build();
    }

    @Operation(summary = "Đặt lại mật khẩu", description = "Sử dụng token được gửi qua email để đặt lại mật khẩu")
    @PostMapping("/reset-password")
    ApiResponse<String> resetPassword(@RequestBody @Valid ResetPasswordRequest request) {
        authenticationService.resetPassword(request);
        return ApiResponse.<String>builder()
                .result("Đặt lại mật khẩu thành công")
                .build();
    }

    @Operation(summary = "Đăng xuất", description = "Vô hiệu hóa Token hiện tại, đẩy Token vào Blacklist")
    @PostMapping("/logout")
    ApiResponse<Void> logout(@RequestBody LogoutRequest logoutRequest) throws ParseException, JOSEException {
        authenticationService.logout(logoutRequest);
        return ApiResponse.<Void>builder().build();
    }
}