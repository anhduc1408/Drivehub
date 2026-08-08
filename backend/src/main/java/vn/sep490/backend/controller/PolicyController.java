package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.PolicyRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PolicyResponse;
import vn.sep490.backend.service.PolicyService;

@RestController
@RequestMapping("/api/v1/policies")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Policy API", description = "Quản lý chính sách. (Public cho GET, Cần quyền OWNER cho CREATE/UPDATE/DELETE)")
public class PolicyController {

    PolicyService policyService;

    @Operation(summary = "Lấy danh sách chính sách (Public)")
    @GetMapping
    public ApiResponse<PageResponse<PolicyResponse>> getAll(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<PolicyResponse>>builder()
                .result(policyService.getAll(pageable))
                .build();
    }

    @Operation(summary = "Lấy chi tiết chính sách theo ID (Public)")
    @GetMapping("/{id}")
    public ApiResponse<PolicyResponse> getById(@PathVariable Long id) {
        return ApiResponse.<PolicyResponse>builder()
                .result(policyService.getById(id))
                .build();
    }

    @Operation(summary = "Tạo mới chính sách (Yêu cầu OWNER)")
    @PostMapping
    public ApiResponse<PolicyResponse> create(@RequestBody PolicyRequest request) {
        return ApiResponse.<PolicyResponse>builder()
                .result(policyService.create(request))
                .build();
    }

    @Operation(summary = "Cập nhật chính sách (Yêu cầu OWNER)")
    @PutMapping("/{id}")
    public ApiResponse<PolicyResponse> update(@PathVariable Long id, @RequestBody PolicyRequest request) {
        return ApiResponse.<PolicyResponse>builder()
                .result(policyService.update(id, request))
                .build();
    }

    @Operation(summary = "Xóa mềm chính sách (Yêu cầu OWNER)")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        policyService.delete(id);
        return ApiResponse.<Void>builder()
                .message("Xóa chính sách thành công")
                .build();
    }
}
