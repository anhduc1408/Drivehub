// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\controller\SystemSettingController.java
package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.SystemSettingRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.BulkCancelResponse;
import vn.sep490.backend.dto.response.SystemSettingResponse;
import vn.sep490.backend.service.SystemSettingService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/manager/system-settings")
@RequiredArgsConstructor
@Tag(name = "System Settings")
@PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'ADMIN')")
public class SystemSettingController {

    private final SystemSettingService service;

    @Operation(summary = "Lấy danh sách tất cả các cấu hình hệ thống")
    @GetMapping
    public ApiResponse<List<SystemSettingResponse>> getAllSettings() {
        return ApiResponse.<List<SystemSettingResponse>>builder()
                .result(service.getAllSettings())
                .build();
    }

    @Operation(summary = "Cập nhật hoặc thêm cấu hình hệ thống mới")
    @PutMapping
    public ApiResponse<SystemSettingResponse> updateSetting(@Valid @RequestBody SystemSettingRequest request) {
        return ApiResponse.<SystemSettingResponse>builder()
                .result(service.updateSetting(request))
                .build();
    }

    @Operation(summary = "Hủy toàn bộ lịch học thực hành của học viên vào tuần sau")
    @PostMapping("/cancel-next-week")
    public ApiResponse<BulkCancelResponse> cancelNextWeekBookings() {
        return ApiResponse.<BulkCancelResponse>builder()
                .result(service.cancelNextWeekBookings())
                .build();
    }
}
