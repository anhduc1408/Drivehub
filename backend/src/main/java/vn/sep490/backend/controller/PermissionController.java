package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.PermissionRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PermissionResponse;
import vn.sep490.backend.service.PermissionService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/permissions")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Permission API", description = "Quản lý quyền hạn (Cần quyền OWNER để thực hiện CRUD)")
public class PermissionController {

    PermissionService permissionService;

    @Operation(summary = "Lấy danh sách quyền hạn")
    @GetMapping
    public ApiResponse<PageResponse<PermissionResponse>> getAll(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<PermissionResponse>>builder()
                .result(permissionService.getAll(pageable))
                .build();
    }

    @Operation(summary = "Lấy quyền hạn theo tên")
    @GetMapping("/{name}")
    public ApiResponse<PermissionResponse> getByName(@PathVariable String name) {
        return ApiResponse.<PermissionResponse>builder()
                .result(permissionService.getByName(name))
                .build();
    }

    @Operation(summary = "Tạo mới một quyền hạn")
    @PostMapping
    public ApiResponse<PermissionResponse> create(@RequestBody PermissionRequest request) {
        return ApiResponse.<PermissionResponse>builder()
                .result(permissionService.create(request))
                .build();
    }

    @Operation(summary = "Cập nhật quyền hạn")
    @PutMapping("/{name}")
    public ApiResponse<PermissionResponse> update(@PathVariable String name, @RequestBody PermissionRequest request) {
        return ApiResponse.<PermissionResponse>builder()
                .result(permissionService.update(name, request))
                .build();
    }

    @Operation(summary = "Xóa (Soft delete) quyền hạn")
    @DeleteMapping("/{name}")
    public ApiResponse<Void> delete(@PathVariable String name) {
        permissionService.delete(name);
        return ApiResponse.<Void>builder().build();
    }
}