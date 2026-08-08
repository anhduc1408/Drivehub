package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.RuleRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.RuleResponse;
import vn.sep490.backend.service.RuleService;

@RestController
@RequestMapping("/api/v1/rules")
@RequiredArgsConstructor
@Tag(name = "System Rules")
public class RuleController {

    private final RuleService ruleService;

    @Operation(summary = "Lấy danh sách luật (có phân trang)")
    @GetMapping
    public ApiResponse<PageResponse<RuleResponse>> getAll(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<RuleResponse>>builder()
                .result(ruleService.getAll(pageable))
                .build();
    }

    @Operation(summary = "Xem chi tiết luật")
    @GetMapping("/{id}")
    public ApiResponse<RuleResponse> getById(@PathVariable Long id) {
        return ApiResponse.<RuleResponse>builder()
                .result(ruleService.getById(id))
                .build();
    }

    @Operation(summary = "Tạo mới luật (Yêu cầu OWNER)")
    @PostMapping
    public ApiResponse<RuleResponse> create(@RequestBody RuleRequest request) {
        return ApiResponse.<RuleResponse>builder()
                .result(ruleService.create(request))
                .build();
    }

    @Operation(summary = "Cập nhật luật (Yêu cầu OWNER)")
    @PutMapping("/{id}")
    public ApiResponse<RuleResponse> update(@PathVariable Long id, @RequestBody RuleRequest request) {
        return ApiResponse.<RuleResponse>builder()
                .result(ruleService.update(id, request))
                .build();
    }

    @Operation(summary = "Xóa mềm luật (Yêu cầu OWNER)")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        ruleService.delete(id);
        return ApiResponse.<Void>builder()
                .message("Xóa luật thành công")
                .build();
    }
}
