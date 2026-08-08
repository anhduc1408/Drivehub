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
import vn.sep490.backend.dto.request.CourseRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.CourseResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.CourseService;

@RestController
@RequestMapping("/api/v1/courses")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Course API", description = "Quản lý khóa học")
public class CourseController {

    CourseService courseService;

    @Operation(summary = "Lấy danh sách khóa học")
    @GetMapping
    public ApiResponse<PageResponse<CourseResponse>> getCourses(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String editStatus,
            @RequestParam(required = false) vn.sep490.backend.enums.CourseCategory category) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<CourseResponse>>builder()
                .result(courseService.getCourses(pageable, search, status, editStatus, category))
                .build();
    }

    @Operation(summary = "Lấy chi tiết khóa học")
    @GetMapping("/{id}")
    public ApiResponse<CourseResponse> getCourseById(@PathVariable Long id) {
        return ApiResponse.<CourseResponse>builder()
                .result(courseService.getCourseById(id))
                .build();
    }

    @Operation(summary = "Tạo mới khóa học")
    @PostMapping(consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<CourseResponse> createCourse(
            @RequestPart("data") CourseRequest request,
            @RequestPart(value = "image", required = false) org.springframework.web.multipart.MultipartFile image) {
        return ApiResponse.<CourseResponse>builder()
                .result(courseService.createCourse(request, image))
                .build();
    }

    @Operation(summary = "Cập nhật khóa học")
    @PutMapping(value = "/{id}", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<CourseResponse> updateCourse(
            @PathVariable Long id, 
            @RequestPart("data") CourseRequest request,
            @RequestPart(value = "image", required = false) org.springframework.web.multipart.MultipartFile image) {
        return ApiResponse.<CourseResponse>builder()
                .result(courseService.updateCourse(id, request, image))
                .build();
    }

    @Operation(summary = "Yêu cầu ngừng hoạt động khóa học (Manager)")
    @PostMapping("/{id}/request-deactivate")
    public ApiResponse<String> requestDeactivate(
            @PathVariable Long id,
            @Valid @RequestBody vn.sep490.backend.dto.request.CourseDeactivateRequest request) {
        courseService.requestDeactivate(id, request);
        return ApiResponse.<String>builder().result("Requested Deactivation").build();
    }

    @Operation(summary = "Hủy yêu cầu duyệt khóa học")
    @PostMapping("/{id}/cancel-approval")
    public ApiResponse<String> cancelApproval(@PathVariable Long id) {
        courseService.cancelApproval(id);
        return ApiResponse.<String>builder().result("Canceled").build();
    }

    @Operation(summary = "Hủy bỏ bản nháp cập nhật")
    @DeleteMapping("/{id}/draft")
    public ApiResponse<String> discardDraft(@PathVariable Long id) {
        courseService.discardDraft(id);
        return ApiResponse.<String>builder().result("Draft discarded").build();
    }

    @Operation(summary = "Xóa vĩnh viễn bản nháp hoặc khóa học bị từ chối")
    @DeleteMapping("/{id}")
    public ApiResponse<String> deleteCourse(@PathVariable Long id) {
        courseService.deleteCourse(id);
        return ApiResponse.<String>builder().result("Course deleted").build();
    }

    @Operation(summary = "Lấy danh sách chờ phê duyệt (Owner)")
    @GetMapping("/approvals")
    public ApiResponse<PageResponse<CourseResponse>> getPendingApprovals(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam String type) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<CourseResponse>>builder()
                .result(courseService.getPendingApprovals(pageable, type))
                .build();
    }

    @Operation(summary = "Phê duyệt / Từ chối khóa học (Owner)")
    @PostMapping("/{id}/review")
    public ApiResponse<CourseResponse> reviewCourse(
            @PathVariable Long id,
            @Valid @RequestBody vn.sep490.backend.dto.request.CourseReviewRequest request) {
        return ApiResponse.<CourseResponse>builder()
                .result(courseService.reviewCourse(id, request))
                .build();
    }
}
