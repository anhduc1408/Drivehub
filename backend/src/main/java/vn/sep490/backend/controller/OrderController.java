package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.CourseEnrollRequest;
import vn.sep490.backend.dto.request.SendOtpRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.CourseEligibilityResponse;
import vn.sep490.backend.dto.response.CourseEnrollResponse;
import vn.sep490.backend.service.EnrollmentService;
import vn.sep490.backend.service.OtpService;

@RestController
@RequestMapping("/api/v1/orders")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Orders / Enrollment API", description = "Quản lý mua khóa học và thanh toán (UC-07)")
public class OrderController {

    private final EnrollmentService enrollmentService;
    private final OtpService otpService;

    @Operation(summary = "Gửi OTP cho tài khoản GUEST mua khóa học")
    @PostMapping("/send-otp")
    public ApiResponse<String> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        otpService.sendOtp(request.getEmail());
        return ApiResponse.<String>builder()
                .result("Gửi OTP thành công!")
                .build();
    }

    @Operation(summary = "Đăng ký khóa học và khởi tạo thanh toán")
    @PostMapping("/submit")
    public ApiResponse<CourseEnrollResponse> submitOrder(@Valid @RequestBody CourseEnrollRequest request) {
        CourseEnrollResponse response = enrollmentService.enrollCourse(request);
        return ApiResponse.<CourseEnrollResponse>builder()
                .result(response)
                .build();
    }

    @Operation(summary = "Kiểm tra tính hợp lệ khi mua khóa học")
    @GetMapping("/eligibility/{courseId}")
    public ApiResponse<CourseEligibilityResponse> checkEligibility(@PathVariable Long courseId) {
        CourseEligibilityResponse response = enrollmentService.checkEligibility(courseId);
        return ApiResponse.<CourseEligibilityResponse>builder()
                .result(response)
                .build();
    }
}
