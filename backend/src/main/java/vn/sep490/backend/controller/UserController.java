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
import vn.sep490.backend.dto.request.UserCreationRequest;
import vn.sep490.backend.dto.request.UserUpdateRequest;
import vn.sep490.backend.dto.request.UserRolesUpdateRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.UserResponse;
import vn.sep490.backend.service.UserService;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "User API", description = "Quản lý người dùng")
public class UserController {

    UserService userService;

    @Operation(summary = "Đăng ký tài khoản (Public)", description = "Người dùng tự đăng ký, mặc định ROLE là USER")
    @PostMapping("/register")
    public ApiResponse<UserResponse> register(@Valid @RequestBody UserCreationRequest request) {
        return ApiResponse.<UserResponse>builder()
                .result(userService.register(request))
                .build();
    }

    @Operation(summary = "Tạo mới tài khoản (Admin/Owner)", description = "Chủ hệ thống tạo tài khoản với các Role tùy chọn")
    @PostMapping
    public ApiResponse<UserResponse> create(@Valid @RequestBody UserCreationRequest request) {
        return ApiResponse.<UserResponse>builder()
                .result(userService.create(request))
                .build();
    }

    @Operation(summary = "Lấy danh sách người dùng")
    @GetMapping
    public ApiResponse<PageResponse<UserResponse>> getAll(
            @RequestParam(required = false) String role,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<UserResponse>>builder()
                .result(userService.getAll(role, pageable))
                .build();
    }

    @Operation(summary = "Lấy thông tin tài khoản hiện tại")
    @GetMapping("/me")
    public ApiResponse<UserResponse> getMyInfo() {
        return ApiResponse.<UserResponse>builder()
                .result(userService.getMyInfo())
                .build();
    }

    @Operation(summary = "Lấy danh sách giảng viên")
    @GetMapping("/instructors")
    public ApiResponse<java.util.List<UserResponse>> getInstructors() {
        return ApiResponse.<java.util.List<UserResponse>>builder()
                .result(userService.getInstructors())
                .build();
    }

    @Operation(summary = "Lấy thông tin một người dùng")
    @GetMapping("/{id}")
    public ApiResponse<UserResponse> getById(@PathVariable int id) {
        return ApiResponse.<UserResponse>builder()
                .result(userService.getById(id))
                .build();
    }

    @Operation(summary = "Cập nhật thông tin người dùng")
    @PutMapping("/{id}")
    public ApiResponse<UserResponse> update(@PathVariable int id, @Valid @RequestBody UserUpdateRequest request) {
        return ApiResponse.<UserResponse>builder()
                .result(userService.update(id, request))
                .build();
    }

    @Operation(summary = "Phân quyền người dùng (Yêu cầu OWNER)")
    @PatchMapping("/{id}/roles")
    public ApiResponse<UserResponse> updateRoles(@PathVariable int id, @Valid @RequestBody UserRolesUpdateRequest request) {
        return ApiResponse.<UserResponse>builder()
                .result(userService.updateRoles(id, request))
                .success(true)
                .message("Phân quyền người dùng thành công!")
                .build();
    }

    @Operation(summary = "Xóa (Soft delete) người dùng")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable int id) {
        userService.delete(id);
        return ApiResponse.<Void>builder().build();
    }

    @Operation(summary = "Vô hiệu hóa tài khoản (Yêu cầu OWNER)")
    @PutMapping("/{id}/deactivate")
    public ApiResponse<UserResponse> deactivate(@PathVariable int id) {
        return ApiResponse.<UserResponse>builder()
                .result(userService.deactivate(id))
                .success(true)
                .message("Vô hiệu hoá tài khoản thành công!")
                .build();
    }

    @Operation(summary = "Kích hoạt tài khoản (Yêu cầu OWNER)")
    @PutMapping("/{id}/activate")
    public ApiResponse<UserResponse> activate(@PathVariable int id) {
        return ApiResponse.<UserResponse>builder()
                .result(userService.activate(id))
                .success(true)
                .message("Kích hoạt tài khoản thành công!")
                .build();
    }
}