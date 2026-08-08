package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.RoleRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.RoleResponse;
import vn.sep490.backend.service.RoleService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/roles")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Role API", description = "Quản lý vai trò (Cần quyền OWNER để CRUD)")
public class RoleController {

    RoleService roleService;

    @Operation(summary = "Lấy danh sách vai trò")
    @GetMapping
    public ApiResponse<PageResponse<RoleResponse>> getAll(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<RoleResponse>>builder()
                .result(roleService.getAll(pageable))
                .build();
    }

    @Operation(summary = "Lấy vai trò theo tên")
    @GetMapping("/{name}")
    public ApiResponse<RoleResponse> getByName(@PathVariable String name) {
        return ApiResponse.<RoleResponse>builder()
                .result(roleService.getByName(name))
                .build();
    }

    @Operation(summary = "Tạo mới một vai trò")
    @PostMapping
    public ApiResponse<RoleResponse> create(@RequestBody RoleRequest request) {
        return ApiResponse.<RoleResponse>builder()
                .result(roleService.create(request))
                .build();
    }

    @Operation(summary = "Cập nhật vai trò (và quyền hạn của nó)")
    @PutMapping("/{name}")
    public ApiResponse<RoleResponse> update(@PathVariable String name, @RequestBody RoleRequest request) {
        return ApiResponse.<RoleResponse>builder()
                .result(roleService.update(name, request))
                .build();
    }

    @Operation(summary = "Xóa (Soft delete) vai trò")
    @DeleteMapping("/{name}")
    public ApiResponse<Void> delete(@PathVariable String name) {
        roleService.delete(name);
        return ApiResponse.<Void>builder().build();
    }
}