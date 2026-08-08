package vn.sep490.backend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.request.ProgressSettingRequest;
import vn.sep490.backend.dto.response.ProgressSettingResponse;
import vn.sep490.backend.service.LearningProgressSettingService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/manager/learning-progress-settings")
@RequiredArgsConstructor
public class LearningProgressSettingController {

    private final LearningProgressSettingService service;

    @PostMapping
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ApiResponse<ProgressSettingResponse> createSetting(@Valid @RequestBody ProgressSettingRequest request) {
        return ApiResponse.<ProgressSettingResponse>builder()
                .result(service.createSetting(request))
                .build();
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ApiResponse<ProgressSettingResponse> updateSetting(
            @PathVariable Long id, 
            @Valid @RequestBody ProgressSettingRequest request) {
        return ApiResponse.<ProgressSettingResponse>builder()
                .result(service.updateSetting(id, request))
                .build();
    }

    @PatchMapping("/{id}/hide")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ApiResponse<Void> hideSetting(@PathVariable Long id) {
        service.hideSetting(id);
        return ApiResponse.<Void>builder()
                .message("Đã ẩn tiến trình thành công")
                .build();
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ApiResponse<List<ProgressSettingResponse>> getAllSettings() {
        return ApiResponse.<List<ProgressSettingResponse>>builder()
                .result(service.getAllSettings())
                .build();
    }

    @GetMapping("/active")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN', 'STAFF', 'TEACHER')")
    public ApiResponse<List<ProgressSettingResponse>> getActiveSettings() {
        return ApiResponse.<List<ProgressSettingResponse>>builder()
                .result(service.getActiveSettings())
                .build();
    }
}
