// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\controller\LearningLocationController.java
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
import vn.sep490.backend.dto.request.InstructorAssignmentRequest;
import vn.sep490.backend.dto.request.LearningLocationRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.InstructorProfileResponse;
import vn.sep490.backend.dto.response.LearningLocationResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.LearningLocationService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/learning-locations")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Learning Location API", description = "Quản lý địa điểm học thực hành")
public class LearningLocationController {

    LearningLocationService learningLocationService;

    @Operation(summary = "Lấy danh sách địa điểm học (có phân trang và tìm kiếm)")
    @GetMapping
    public ApiResponse<PageResponse<LearningLocationResponse>> getAllLocations(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<LearningLocationResponse>>builder()
                .result(learningLocationService.getAllLocations(search, pageable))
                .build();
    }

    @Operation(summary = "Lấy danh sách tất cả các địa điểm học đang hoạt động")
    @GetMapping("/active")
    public ApiResponse<List<LearningLocationResponse>> getAllActiveLocations() {
        return ApiResponse.<List<LearningLocationResponse>>builder()
                .result(learningLocationService.getAllActiveLocations())
                .build();
    }

    @Operation(summary = "Lấy chi tiết một địa điểm học")
    @GetMapping("/resolve-map-url")
    public ApiResponse<String> resolveMapUrl(@RequestParam String url) {
        return ApiResponse.<String>builder()
                .result(learningLocationService.resolveMapUrl(url))
                .success(true)
                .build();
    }

    @Operation(summary = "Lấy chi tiết một địa điểm học")
    @GetMapping("/{id}")
    public ApiResponse<LearningLocationResponse> getLocationById(@PathVariable Long id) {
        return ApiResponse.<LearningLocationResponse>builder()
                .result(learningLocationService.getLocationById(id))
                .build();
    }

    @Operation(summary = "Tạo mới địa điểm học (Admin/Manager)")
    @PostMapping
    public ApiResponse<LearningLocationResponse> createLocation(@Valid @RequestBody LearningLocationRequest request) {
        return ApiResponse.<LearningLocationResponse>builder()
                .result(learningLocationService.createLocation(request))
                .success(true)
                .message("Tạo địa điểm học thành công")
                .build();
    }

    @Operation(summary = "Cập nhật địa điểm học (Admin/Manager)")
    @PutMapping("/{id}")
    public ApiResponse<LearningLocationResponse> updateLocation(
            @PathVariable Long id,
            @Valid @RequestBody LearningLocationRequest request) {
        return ApiResponse.<LearningLocationResponse>builder()
                .result(learningLocationService.updateLocation(id, request))
                .success(true)
                .message("Cập nhật địa điểm học thành công")
                .build();
    }

    @Operation(summary = "Xóa (Soft delete) địa điểm học (Admin/Manager)")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteLocation(@PathVariable Long id) {
        learningLocationService.deleteLocation(id);
        return ApiResponse.<Void>builder()
                .success(true)
                .message("Xóa địa điểm học thành công")
                .build();
    }

    @Operation(summary = "Lấy danh sách giảng viên đã gán vào địa điểm học")
    @GetMapping("/{id}/instructors")
    public ApiResponse<List<InstructorProfileResponse>> getAssignedInstructors(@PathVariable Long id) {
        return ApiResponse.<List<InstructorProfileResponse>>builder()
                .result(learningLocationService.getAssignedInstructors(id))
                .build();
    }

    @Operation(summary = "Lấy danh sách phân công giảng viên trên toàn hệ thống (Admin/Manager)")
    @GetMapping("/assignments")
    public ApiResponse<List<InstructorProfileResponse>> getAllAssignments() {
        return ApiResponse.<List<InstructorProfileResponse>>builder()
                .result(learningLocationService.getAllAssignments())
                .build();
    }

    @Operation(summary = "Gán giảng viên và hạng bằng đào tạo vào địa điểm học (Admin/Manager)")
    @PostMapping("/{id}/instructors")
    public ApiResponse<Void> assignInstructor(
            @PathVariable Long id,
            @Valid @RequestBody InstructorAssignmentRequest request) {
        learningLocationService.assignInstructor(id, request);
        return ApiResponse.<Void>builder()
                .success(true)
                .message("Gán giảng viên vào địa điểm học thành công")
                .build();
    }

    @Operation(summary = "Gỡ gán giảng viên khỏi địa điểm học (Admin/Manager)")
    @DeleteMapping("/{id}/instructors/{instructorId}")
    public ApiResponse<Void> unassignInstructor(
            @PathVariable Long id,
            @PathVariable Integer instructorId) {
        learningLocationService.unassignInstructor(id, instructorId);
        return ApiResponse.<Void>builder()
                .success(true)
                .message("Gỡ giảng viên khỏi địa điểm học thành công")
                .build();
    }
}
