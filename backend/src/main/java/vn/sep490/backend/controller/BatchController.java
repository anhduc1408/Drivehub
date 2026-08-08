package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.BatchLearnerRequest;
import vn.sep490.backend.dto.request.BatchLockRequest;
import vn.sep490.backend.dto.request.BatchRequest;
import vn.sep490.backend.dto.request.BatchReviewRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.BatchResponse;
import vn.sep490.backend.dto.response.LearnerSearchResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.BatchService;

@RestController
@RequestMapping("/api/v1/batches")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Batch (Class) API", description = "Quản lý lớp học")
public class BatchController {

    BatchService batchService;

    // ─── UC-08: Danh sách lớp học ──────────────────────────────────────
    @Operation(summary = "Lấy danh sách lớp học (Manager)")
    @GetMapping
    public ApiResponse<PageResponse<BatchResponse>> getBatches(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String editStatus,
            @RequestParam(required = false) Long courseId) {
        Pageable pageable = PageRequest.of(page - 1, size);
        
        Boolean hasPendingUpdate = null;
        if ("PENDING_UPDATE".equals(editStatus)) hasPendingUpdate = true;
        else if ("NONE".equals(editStatus)) hasPendingUpdate = false;
        
        return ApiResponse.<PageResponse<BatchResponse>>builder()
                .result(batchService.getBatches(pageable, search, status, courseId, hasPendingUpdate))
                .build();
    }

    // ─── UC-08: Chi tiết lớp học ───────────────────────────────────────
    @Operation(summary = "Lấy chi tiết lớp học")
    @GetMapping("/{id}")
    public ApiResponse<BatchResponse> getBatchById(@PathVariable Long id) {
        return ApiResponse.<BatchResponse>builder()
                .result(batchService.getBatchById(id))
                .build();
    }

    // ─── UC-07: Tạo mới lớp học ───────────────────────────────────────
    @Operation(summary = "Tạo mới lớp học (Manager)")
    @PostMapping
    public ApiResponse<BatchResponse> createBatch(@Valid @RequestBody BatchRequest request) {
        return ApiResponse.<BatchResponse>builder()
                .result(batchService.createBatch(request))
                .build();
    }

    // ─── UC-09: Cập nhật metadata lớp học ──────────────────────────────
    @Operation(summary = "Yêu cầu cập nhật thông tin lớp (Manager)")
    @PutMapping("/{id}")
    public ApiResponse<BatchResponse> updateBatchMetadata(
            @PathVariable Long id,
            @Valid @RequestBody BatchRequest request) {
        return ApiResponse.<BatchResponse>builder()
                .result(batchService.updateBatchMetadata(id, request))
                .build();
    }

    // ─── UC-07 Alt-3: Hủy yêu cầu duyệt tạo lớp ─────────────────────
    @Operation(summary = "Hủy yêu cầu duyệt tạo lớp (Manager)")
    @PostMapping("/{id}/cancel-approval")
    public ApiResponse<String> cancelApproval(@PathVariable Long id) {
        batchService.cancelApproval(id);
        return ApiResponse.<String>builder().result("Đã rút lại yêu cầu phê duyệt").build();
    }

    // ─── UC-09 Alt-1: Hủy yêu cầu duyệt cập nhật ─────────────────────
    @Operation(summary = "Hủy yêu cầu duyệt cập nhật (Manager)")
    @PostMapping("/{id}/cancel-update")
    public ApiResponse<String> cancelUpdateRequest(@PathVariable Long id) {
        batchService.cancelUpdateRequest(id);
        return ApiResponse.<String>builder().result("Đã rút lại yêu cầu cập nhật").build();
    }

    // ─── UC-08 Alt-2: Xóa bản nháp ────────────────────────────────────
    @Operation(summary = "Xóa bản nháp lớp học (Manager)")
    @DeleteMapping("/{id}")
    public ApiResponse<String> deleteDraft(@PathVariable Long id) {
        batchService.deleteDraft(id);
        return ApiResponse.<String>builder().result("Xóa bản nháp thành công").build();
    }

    // ─── UC-10: Thêm học viên vào lớp ─────────────────────────────────
    @Operation(summary = "Thêm học viên vào lớp (Manager)")
    @PostMapping("/{id}/learners")
    public ApiResponse<BatchResponse> addLearners(
            @PathVariable Long id,
            @Valid @RequestBody BatchLearnerRequest request) {
        return ApiResponse.<BatchResponse>builder()
                .result(batchService.addLearners(id, request))
                .build();
    }

    // ─── UC-10 Alt-1: Xóa học viên khỏi lớp ──────────────────────────
    @Operation(summary = "Xóa học viên khỏi lớp (Manager)")
    @DeleteMapping("/{id}/learners/{learnerCourseId}")
    public ApiResponse<BatchResponse> removeLearner(
            @PathVariable Long id,
            @PathVariable Long learnerCourseId) {
        return ApiResponse.<BatchResponse>builder()
                .result(batchService.removeLearner(id, learnerCourseId))
                .build();
    }

    // ─── UC-10: Lấy danh sách học viên đủ điều kiện ───────────────────
    @Operation(summary = "Lấy học viên đủ điều kiện xếp lớp")
    @GetMapping("/{id}/eligible-learners")
    public ApiResponse<PageResponse<LearnerSearchResponse>> getEligibleLearners(
            @PathVariable Long id,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<LearnerSearchResponse>>builder()
                .result(batchService.getEligibleLearners(id, pageable, search))
                .build();
    }

    @Operation(summary = "Lấy danh sách học viên trong lớp")
    @GetMapping("/{id}/learners")
    public ApiResponse<java.util.List<LearnerSearchResponse>> getBatchLearners(@PathVariable Long id) {
        return ApiResponse.<java.util.List<LearnerSearchResponse>>builder()
                .result(batchService.getBatchLearners(id))
                .build();
    }

    @Operation(summary = "Xuất danh sách học viên trong lớp ra Excel")
    @GetMapping(value = "/{id}/learners/export")
    public org.springframework.http.ResponseEntity<?> exportBatchLearners(@PathVariable Long id) {
        try {
            byte[] excelContent = batchService.exportBatchLearnersToExcel(id);
            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.setContentDispositionFormData("attachment", "danh_sach_hoc_vien.xlsx");
            headers.setContentType(org.springframework.http.MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
            return org.springframework.http.ResponseEntity.ok()
                    .headers(headers)
                    .body(excelContent);
        } catch (Exception e) {
            try {
                java.io.StringWriter sw = new java.io.StringWriter();
                e.printStackTrace(new java.io.PrintWriter(sw));
                java.nio.file.Files.write(java.nio.file.Paths.get("CONTROLLER_ERROR.txt"), sw.toString().getBytes());
            } catch (Exception ignored) {}
            return org.springframework.http.ResponseEntity.internalServerError().body(e.getMessage());
        }
    }

    // ─── UC-11: Chốt lớp ──────────────────────────────────────────────
    @Operation(summary = "Chốt lớp học (Manager)")
    @PostMapping("/{id}/lock")
    public ApiResponse<BatchResponse> lockBatch(
            @PathVariable Long id,
            @Valid @RequestBody BatchLockRequest request) {
        return ApiResponse.<BatchResponse>builder()
                .result(batchService.lockBatch(id, request))
                .build();
    }

    // ─── UC-12: Danh sách chờ phê duyệt (Owner) ──────────────────────
    @Operation(summary = "Lấy danh sách lớp chờ phê duyệt (Owner)")
    @GetMapping("/approvals")
    public ApiResponse<PageResponse<BatchResponse>> getPendingApprovals(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "CREATE_CLASS") String type) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<BatchResponse>>builder()
                .result(batchService.getPendingApprovals(pageable, type))
                .build();
    }

    // ─── UC-12: Phê duyệt / Từ chối (Owner) ──────────────────────────
    @Operation(summary = "Phê duyệt / từ chối lớp học (Owner)")
    @PostMapping("/{id}/review")
    public ApiResponse<BatchResponse> reviewBatch(
            @PathVariable Long id,
            @Valid @RequestBody BatchReviewRequest request) {
        return ApiResponse.<BatchResponse>builder()
                .result(batchService.reviewBatch(id, request))
                .build();
    }
}
