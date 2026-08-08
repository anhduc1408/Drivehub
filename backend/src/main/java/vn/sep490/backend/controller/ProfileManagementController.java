package vn.sep490.backend.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.request.AssignSaleRequest;
import vn.sep490.backend.dto.request.CancelApprovalRequest;
import vn.sep490.backend.dto.response.ManagerProfileResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.enums.ProfileStatus;
import vn.sep490.backend.service.ProfileManagementService;
import io.swagger.v3.oas.annotations.Operation;
import org.springframework.data.domain.PageRequest;

import java.util.List;

@RestController
@RequestMapping("/api/v1/manager/profiles")
@RequiredArgsConstructor
public class ProfileManagementController {

    private final ProfileManagementService profileManagementService;

    @Operation(summary = "Lấy danh sách hồ sơ cần quản lý (theo trạng thái)")
    @GetMapping
    public ApiResponse<PageResponse<ManagerProfileResponse>> getProfilesByStatus(
            @RequestParam(required = false) List<ProfileStatus> statuses,
            @RequestParam(required = false) Boolean assigned,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String classType,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page > 0 ? page - 1 : 0, size);
        org.springframework.data.domain.Page<ManagerProfileResponse> pageResult = profileManagementService.getProfilesByStatus(statuses, assigned, keyword, classType, pageable);
        PageResponse<ManagerProfileResponse> pageResponse = new PageResponse<>();
        pageResponse.setPageNumber(pageResult.getNumber() + 1);
        pageResponse.setPageSize(pageResult.getSize());
        pageResponse.setTotalElements(pageResult.getTotalElements());
        pageResponse.setTotalPages(pageResult.getTotalPages());
        pageResponse.setData(pageResult.getContent());
        
        return ApiResponse.<PageResponse<ManagerProfileResponse>>builder()
                .result(pageResponse)
                .build();
    }

    @PostMapping("/{id}/delegate")
    public ApiResponse<ManagerProfileResponse> delegateProfile(
            @PathVariable int id,
            @Valid @RequestBody AssignSaleRequest request,
            HttpServletRequest servletRequest) {
        String ipAddress = servletRequest.getRemoteAddr();
        // Use placeholder managerId since authentication extraction is handled by standard security context usually
        Integer mockManagerId = 1; 
        ManagerProfileResponse response = profileManagementService.delegateProfile(id, request, ipAddress, mockManagerId);
        return ApiResponse.<ManagerProfileResponse>builder()
                .code(200)
                .message("Gán hồ sơ thành công")
                .result(response)
                .build();
    }

    @PostMapping("/{id}/reassign")
    public ApiResponse<ManagerProfileResponse> reassignProfile(
            @PathVariable int id,
            @Valid @RequestBody AssignSaleRequest request,
            HttpServletRequest servletRequest) {
        String ipAddress = servletRequest.getRemoteAddr();
        Integer mockManagerId = 1; 
        ManagerProfileResponse response = profileManagementService.reassignProfile(id, request, ipAddress, mockManagerId);
        return ApiResponse.<ManagerProfileResponse>builder()
                .code(200)
                .message("Thu hồi và gán lại thành công")
                .result(response)
                .build();
    }

    @PostMapping("/{id}/cancel-approval")
    public ApiResponse<ManagerProfileResponse> cancelApproval(
            @PathVariable int id,
            @Valid @RequestBody CancelApprovalRequest request,
            HttpServletRequest servletRequest) {
        String ipAddress = servletRequest.getRemoteAddr();
        Integer mockManagerId = 1; 
        ManagerProfileResponse response = profileManagementService.cancelApproval(id, request, ipAddress, mockManagerId);
        return ApiResponse.<ManagerProfileResponse>builder()
                .code(200)
                .message("Hủy phê duyệt thành công, đã ghi nhận Strike.")
                .result(response)
                .build();
    }

    @GetMapping("/{id}/audits")
    public ApiResponse<List<vn.sep490.backend.dto.response.ProfileAuditLogResponse>> getAuditLogs(@PathVariable int id) {
        List<vn.sep490.backend.dto.response.ProfileAuditLogResponse> logs = profileManagementService.getAuditLogs(id);
        return ApiResponse.<List<vn.sep490.backend.dto.response.ProfileAuditLogResponse>>builder()
                .code(200)
                .message("Thành công")
                .result(logs)
                .build();
    }
}
