package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.SystemHolidayRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.SystemHolidayResponse;
import vn.sep490.backend.service.SystemHolidayService;

@RestController
@RequestMapping("/api/v1/system-holidays")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "System Holiday API", description = "Quản lý ngày nghỉ lễ hệ thống. (Cần quyền MANAGER cho CREATE/UPDATE/DELETE)")
public class SystemHolidayController {

    SystemHolidayService systemHolidayService;

    @Operation(summary = "Lấy danh sách ngày nghỉ lễ")
    @GetMapping
    public ApiResponse<PageResponse<SystemHolidayResponse>> getAll(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<SystemHolidayResponse>>builder()
                .result(systemHolidayService.getAll(pageable))
                .build();
    }

    @Operation(summary = "Lấy chi tiết ngày nghỉ lễ theo ID")
    @GetMapping("/{id}")
    public ApiResponse<SystemHolidayResponse> getById(@PathVariable Long id) {
        return ApiResponse.<SystemHolidayResponse>builder()
                .result(systemHolidayService.getById(id))
                .build();
    }

    @Operation(summary = "Tạo mới ngày nghỉ lễ (Yêu cầu MANAGER)")
    @PostMapping
    public ApiResponse<SystemHolidayResponse> create(@RequestBody SystemHolidayRequest request) {
        return ApiResponse.<SystemHolidayResponse>builder()
                .result(systemHolidayService.create(request))
                .build();
    }

    @Operation(summary = "Cập nhật ngày nghỉ lễ (Yêu cầu MANAGER)")
    @PutMapping("/{id}")
    public ApiResponse<SystemHolidayResponse> update(@PathVariable Long id, @RequestBody SystemHolidayRequest request) {
        return ApiResponse.<SystemHolidayResponse>builder()
                .result(systemHolidayService.update(id, request))
                .build();
    }

    @Operation(summary = "Xóa mềm ngày nghỉ lễ (Yêu cầu MANAGER)")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        systemHolidayService.delete(id);
        return ApiResponse.<Void>builder()
                .message("Xóa ngày nghỉ lễ thành công")
                .build();
    }
}
