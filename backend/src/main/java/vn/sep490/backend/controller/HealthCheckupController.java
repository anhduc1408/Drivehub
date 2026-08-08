// d:\SE_GRA_ELE\drivehub\backend\src\main\java\vn\sep490\backend\controller\HealthCheckupController.java
package vn.sep490.backend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.BulkUpdateMedicalStatusRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.HealthCheckupLearnerResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.HealthCheckupService;

import java.util.List;

/**
 * REST Controller for UC-59, UC-60, UC-61 - Health Checkup Management.
 * Base path: /api/v1/health-checkup
 */
@RestController
@RequestMapping("/api/v1/health-checkup")
@RequiredArgsConstructor
public class HealthCheckupController {

    private final HealthCheckupService healthCheckupService;

    /**
     * UC-59: Search learners by medical exam date range.
     * GET /api/v1/health-checkup/search-by-date?fromDate=yyyy-MM-dd&toDate=yyyy-MM-dd&page=0&size=10
     */
    @GetMapping("/search-by-date")
    public ResponseEntity<ApiResponse<PageResponse<HealthCheckupLearnerResponse>>> searchByDateRange(
            @RequestParam String fromDate,
            @RequestParam String toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        PageResponse<HealthCheckupLearnerResponse> result =
                healthCheckupService.searchByDateRange(fromDate, toDate, page, size);

        return ResponseEntity.ok(ApiResponse.<PageResponse<HealthCheckupLearnerResponse>>builder()
                .code(1000)
                .message("Tìm kiếm thành công")
                .result(result)
                .success(true)
                .build());
    }

    /**
     * UC-60: Search learner by exact email or phone number.
     * GET /api/v1/health-checkup/search-by-keyword?keyword=...
     */
    @GetMapping("/search-by-keyword")
    public ResponseEntity<ApiResponse<List<HealthCheckupLearnerResponse>>> searchByEmailOrPhone(
            @RequestParam String keyword
    ) {
        List<HealthCheckupLearnerResponse> result =
                healthCheckupService.searchByEmailOrPhone(keyword);

        return ResponseEntity.ok(ApiResponse.<List<HealthCheckupLearnerResponse>>builder()
                .code(1000)
                .message("Tìm kiếm thành công")
                .result(result)
                .success(true)
                .build());
    }

    /**
     * UC-61: Bulk update health checkup status.
     * PUT /api/v1/health-checkup/bulk-update-status
     */
    @PutMapping("/bulk-update-status")
    public ResponseEntity<ApiResponse<Void>> bulkUpdateStatus(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody BulkUpdateMedicalStatusRequest request
    ) {
        Integer managerId = ((Number) jwt.getClaim("userId")).intValue();
        healthCheckupService.bulkUpdateMedicalStatus(request, managerId);

        return ResponseEntity.ok(ApiResponse.<Void>builder()
                .code(1000)
                .message("Cập nhật trạng thái thành công")
                .success(true)
                .build());
    }
}
