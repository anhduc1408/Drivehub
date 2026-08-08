package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.LeadCreateRequest;
import vn.sep490.backend.dto.request.LeadUpdateRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.LeadResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.enums.LeadStatus;
import vn.sep490.backend.service.LeadService;

@RestController
@RequiredArgsConstructor
@Tag(name = "Lead API", description = "Quản lý khách hàng tiềm năng")
public class LeadController {

    private final LeadService leadService;

    @Operation(summary = "Lấy danh sách khách hàng tiềm năng được phân công (Sale)")
    @GetMapping("/api/v1/leads")
    @PreAuthorize("hasRole('SALE')")
    public ApiResponse<PageResponse<LeadResponse>> getAssignedLeads(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) LeadStatus status,
            @RequestParam(required = false) Long courseId) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<LeadResponse>>builder()
                .result(leadService.getAssignedLeads(pageable, search, status, courseId))
                .build();
    }

    @Operation(summary = "Xem chi tiết hồ sơ khách hàng tiềm năng (Sale)")
    @GetMapping("/api/v1/leads/{id}")
    @PreAuthorize("hasRole('SALE')")
    public ApiResponse<LeadResponse> getLeadDetail(@PathVariable Long id) {
        return ApiResponse.<LeadResponse>builder()
                .result(leadService.getLeadDetail(id))
                .build();
    }

    @Operation(summary = "Cập nhật trạng thái chăm sóc khách hàng (Sale)")
    @PutMapping("/api/v1/leads/{id}/status")
    @PreAuthorize("hasRole('SALE')")
    public ApiResponse<LeadResponse> updateLeadStatus(
            @PathVariable Long id,
            @Valid @RequestBody LeadUpdateRequest request) {
        return ApiResponse.<LeadResponse>builder()
                .result(leadService.updateLeadStatus(id, request))
                .build();
    }

    @Operation(summary = "Đăng ký nhận tư vấn khóa học (Công khai)")
    @PostMapping("/api/public/leads")
    public ApiResponse<LeadResponse> createPublicLead(
            @Valid @RequestBody LeadCreateRequest request) {
        return ApiResponse.<LeadResponse>builder()
                .result(leadService.createPublicLead(request))
                .build();
    }
}
