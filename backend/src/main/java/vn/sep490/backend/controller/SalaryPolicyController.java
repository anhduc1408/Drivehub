package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.SalaryPolicyRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.SalaryPolicyResponse;
import vn.sep490.backend.service.SalaryPolicyService;

@RestController
@RequestMapping("/api/v1/salary-policies")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Salary Policy API", description = "Cấu hình chính sách lương giảng viên. (Yêu cầu quyền MANAGER)")
public class SalaryPolicyController {

    SalaryPolicyService salaryPolicyService;

    @Operation(summary = "Cấu hình chính sách lương (Tạo mới hoặc cập nhật)")
    @PostMapping
    public ApiResponse<SalaryPolicyResponse> configure(@RequestBody SalaryPolicyRequest request) {
        return ApiResponse.<SalaryPolicyResponse>builder()
                .result(salaryPolicyService.configure(request))
                .message("Cấu hình chính sách lương thành công.")
                .build();
    }

    @Operation(summary = "Lấy danh sách cấu hình lương (có phân trang, lọc theo khóa học)")
    @GetMapping
    public ApiResponse<PageResponse<SalaryPolicyResponse>> getAll(
            @RequestParam(required = false) Long courseId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by("createdAt").descending());
        return ApiResponse.<PageResponse<SalaryPolicyResponse>>builder()
                .result(salaryPolicyService.getAll(courseId, pageable))
                .build();
    }

    @Operation(summary = "Lấy cấu hình lương hiện tại của một khóa học")
    @GetMapping("/course/{courseId}/latest")
    public ApiResponse<SalaryPolicyResponse> getLatestByCourse(@PathVariable Long courseId) {
        return ApiResponse.<SalaryPolicyResponse>builder()
                .result(salaryPolicyService.getLatestByCourse(courseId))
                .build();
    }

    @Operation(summary = "Xóa mềm cấu hình lương")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        salaryPolicyService.delete(id);
        return ApiResponse.<Void>builder()
                .message("Đã xóa cấu hình lương.")
                .build();
    }
}
