package vn.sep490.backend.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.EnrollmentSubmitRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.EnrollmentResponse;
import vn.sep490.backend.service.CourseEnrollmentService;
import vn.sep490.backend.service.OpenCvValidationService;

import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/enrollments")
@RequiredArgsConstructor
public class CourseEnrollmentController {

    private final CourseEnrollmentService courseEnrollmentService;
    private final OpenCvValidationService openCvValidationService;

    @GetMapping("/context")
    public ResponseEntity<ApiResponse<vn.sep490.backend.dto.response.EnrollmentContextResponse>> getEnrollmentContext(
            @org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.oauth2.jwt.Jwt jwt) {
        
        Integer userId = jwt != null ? ((Number) jwt.getClaim("userId")).intValue() 
                : (Integer) ((org.springframework.web.context.request.ServletRequestAttributes) org.springframework.web.context.request.RequestContextHolder.getRequestAttributes()).getRequest().getAttribute("userId");
        vn.sep490.backend.dto.response.EnrollmentContextResponse response = courseEnrollmentService.getEnrollmentContext(userId);

        ApiResponse<vn.sep490.backend.dto.response.EnrollmentContextResponse> apiResponse = ApiResponse.<vn.sep490.backend.dto.response.EnrollmentContextResponse>builder()
                .code(1000)
                .message("Enrollment context retrieved")
                .result(response)
                .success(true)
                .data(response)
                .build();

        return ResponseEntity.ok(apiResponse);
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<java.util.List<EnrollmentResponse>>> getMyEnrollment(
            @org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.oauth2.jwt.Jwt jwt) {

        Integer userId = jwt != null ? ((Number) jwt.getClaim("userId")).intValue() 
                : (Integer) ((org.springframework.web.context.request.ServletRequestAttributes) org.springframework.web.context.request.RequestContextHolder.getRequestAttributes()).getRequest().getAttribute("userId");
        java.util.List<EnrollmentResponse> response = courseEnrollmentService.getMyEnrollment(userId);

        ApiResponse<java.util.List<EnrollmentResponse>> apiResponse = ApiResponse.<java.util.List<EnrollmentResponse>>builder()
                .code(1000)
                .message(!response.isEmpty() ? "Enrollments found" : "No enrollment found")
                .result(response)
                .success(true)
                .data(response)
                .build();

        return ResponseEntity.ok(apiResponse);
    }

    @PostMapping("/submit")
    public ResponseEntity<ApiResponse<EnrollmentResponse>> submitEnrollment(
            @org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.oauth2.jwt.Jwt jwt,
            @Valid @RequestBody EnrollmentSubmitRequest request,
            HttpServletRequest httpRequest) {
        
        Integer userId = jwt != null ? ((Number) jwt.getClaim("userId")).intValue() 
                : (Integer) httpRequest.getAttribute("userId");
        String clientIp = httpRequest.getRemoteAddr();
        
        EnrollmentResponse response = courseEnrollmentService.submitEnrollment(userId, request, clientIp);
        
        HttpStatus status = HttpStatus.OK;
        if ("@LOW_QUALITY".equals(response.imageQualityFlag())) {
            status = HttpStatus.ACCEPTED; // 202
        }

        ApiResponse<EnrollmentResponse> apiResponse = ApiResponse.<EnrollmentResponse>builder()
                .code(1000)
                .message("Enrollment submitted successfully")
                .result(response)
                .success(true)
                .data(response)
                .build();
                
        return ResponseEntity.status(status).body(apiResponse);
    }

    @PostMapping("/validate-image")
    public ResponseEntity<ApiResponse<OpenCvValidationService.ImageValidationResult>> validateImage(
            @org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.oauth2.jwt.Jwt jwt,
            @RequestBody Map<String, String> payload) {
        
        Integer userId = jwt != null ? ((Number) jwt.getClaim("userId")).intValue() 
                : (Integer) ((org.springframework.web.context.request.ServletRequestAttributes) org.springframework.web.context.request.RequestContextHolder.getRequestAttributes()).getRequest().getAttribute("userId");
        String base64Image = payload.get("base64Image");
        String imageType = payload.get("imageType");
        
        OpenCvValidationService.ImageValidationResult result = openCvValidationService.validateImage(base64Image, imageType, userId);
        
        ApiResponse<OpenCvValidationService.ImageValidationResult> apiResponse = ApiResponse.<OpenCvValidationService.ImageValidationResult>builder()
                .code(1000)
                .message("Validation complete")
                .success(true)
                .data(result)
                .result(result)
                .build();
                
        return ResponseEntity.ok(apiResponse);
    }

    @PatchMapping("/{id}/medical")
    public ResponseEntity<ApiResponse<EnrollmentResponse>> updateMedicalExamDate(
            @org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.oauth2.jwt.Jwt jwt,
            @PathVariable Integer id,
            @RequestBody Map<String, String> payload,
            HttpServletRequest httpRequest) {
        
        Integer userId = jwt != null ? ((Number) jwt.getClaim("userId")).intValue() 
                : (Integer) httpRequest.getAttribute("userId");
        
        String dateStr = payload.get("medicalExamDate");
        java.util.Date date = null;
        if (dateStr != null && !dateStr.isEmpty()) {
            try {
                date = new java.text.SimpleDateFormat("yyyy-MM-dd").parse(dateStr);
            } catch (Exception e) {
                throw new vn.sep490.backend.exception.AppException(vn.sep490.backend.exception.ErrorCode.INVALID_REQUEST);
            }
        }
        
        EnrollmentResponse response = courseEnrollmentService.updateMedicalExamDate(id, date, userId);
        
        ApiResponse<EnrollmentResponse> apiResponse = ApiResponse.<EnrollmentResponse>builder()
                .code(1000)
                .message("Medical date updated successfully")
                .result(response)
                .success(true)
                .data(response)
                .build();
                
        return ResponseEntity.ok(apiResponse);
    }

    @GetMapping("/images/{type}")
    public ResponseEntity<ApiResponse<String>> getMyImage(
            @org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.oauth2.jwt.Jwt jwt,
            @PathVariable String type,
            HttpServletRequest httpRequest) {
        
        Integer userId = jwt != null ? ((Number) jwt.getClaim("userId")).intValue() 
                : (Integer) httpRequest.getAttribute("userId");
                
        String base64Image = courseEnrollmentService.getMyImage(userId, type);
        
        ApiResponse<String> apiResponse = ApiResponse.<String>builder()
                .code(1000)
                .message("Image retrieved")
                .result(base64Image)
                .success(true)
                .data(base64Image)
                .build();
                
        return ResponseEntity.ok(apiResponse);
    }
}
