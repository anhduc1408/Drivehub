package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.ExamLocationRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.ExamLocationResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.ExamLocationService;

@RestController
@RequestMapping("/api/v1/exam-locations")
@RequiredArgsConstructor
@Tag(name = "Exam Locations")
public class ExamLocationController {

    private final ExamLocationService examLocationService;

    @Operation(summary = "Tạo mới địa điểm thi (Yêu cầu MANAGER)")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ExamLocationResponse> create(@RequestBody @Valid ExamLocationRequest request) {
        return ApiResponse.<ExamLocationResponse>builder()
                .result(examLocationService.create(request))
                .success(true)
                .message("Thêm sân thi thành công.")
                .build();
    }

    @Operation(summary = "Cập nhật địa điểm thi (Yêu cầu MANAGER)")
    @PutMapping("/{id}")
    public ApiResponse<ExamLocationResponse> update(
            @PathVariable Long id, 
            @RequestBody @Valid ExamLocationRequest request) {
        return ApiResponse.<ExamLocationResponse>builder()
                .result(examLocationService.update(id, request))
                .success(true)
                .message("Cập nhật thành công.")
                .build();
    }

    @Operation(summary = "Bật/Tắt hoạt động địa điểm thi (Yêu cầu MANAGER)")
    @PutMapping("/{id}/toggle-status")
    public ApiResponse<ExamLocationResponse> toggleStatus(@PathVariable Long id) {
        return ApiResponse.<ExamLocationResponse>builder()
                .result(examLocationService.toggleStatus(id))
                .success(true)
                .message("Cập nhật trạng thái thành công.")
                .build();
    }

    @Operation(summary = "Xóa mềm địa điểm thi (Yêu cầu MANAGER)")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        examLocationService.delete(id);
        return ApiResponse.<Void>builder()
                .success(true)
                .message("Xóa sân thi thành công.")
                .build();
    }

    @Operation(summary = "Lấy chi tiết địa điểm thi")
    @GetMapping("/{id}")
    public ApiResponse<ExamLocationResponse> getById(@PathVariable Long id) {
        return ApiResponse.<ExamLocationResponse>builder()
                .result(examLocationService.getById(id))
                .success(true)
                .build();
    }

    @Operation(summary = "Lấy danh sách địa điểm thi có tìm kiếm và bộ lọc")
    @GetMapping
    public ApiResponse<PageResponse<ExamLocationResponse>> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String direction) {

        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by(dir, sortBy));

        return ApiResponse.<PageResponse<ExamLocationResponse>>builder()
                .result(examLocationService.getAll(search, status, pageable))
                .success(true)
                .build();
    }
}
