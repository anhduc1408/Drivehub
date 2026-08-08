package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.ProfileApproveRequest;
import vn.sep490.backend.dto.request.ProfileRejectRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.LearnerProfileResponse;
import vn.sep490.backend.service.LearnerProfileService;

@RestController
@RequestMapping("/api/v1/profiles")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Learner Profile API", description = "Quản lý phê duyệt hồ sơ")
public class LearnerProfileController {

    LearnerProfileService learnerProfileService;
    vn.sep490.backend.service.ProfileManagementService profileManagementService;

    @Operation(summary = "Lấy danh sách hồ sơ được gán cho Sale hiện tại")
    @GetMapping("/assigned-to-me")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('SALE')")
    public ApiResponse<vn.sep490.backend.dto.response.PageResponse<vn.sep490.backend.dto.response.ManagerProfileResponse>> getMyAssignedProfiles(
            @RequestParam(required = false) java.util.List<vn.sep490.backend.enums.ProfileStatus> statuses,
            @RequestParam(required = false) String month,
            @RequestParam(required = false) String year,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.oauth2.jwt.Jwt jwt,
            jakarta.servlet.http.HttpServletRequest request) {
        
        Integer userId = jwt != null ? ((Number) jwt.getClaim("userId")).intValue() 
                : (Integer) request.getAttribute("userId");
        
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(page > 0 ? page - 1 : 0, size);
        org.springframework.data.domain.Page<vn.sep490.backend.dto.response.ManagerProfileResponse> pageResult = profileManagementService.getProfilesBySale(userId, statuses, month, year, pageable);
        vn.sep490.backend.dto.response.PageResponse<vn.sep490.backend.dto.response.ManagerProfileResponse> pageResponse = new vn.sep490.backend.dto.response.PageResponse<>();
        pageResponse.setPageNumber(pageResult.getNumber() + 1);
        pageResponse.setPageSize(pageResult.getSize());
        pageResponse.setTotalElements(pageResult.getTotalElements());
        pageResponse.setTotalPages(pageResult.getTotalPages());
        pageResponse.setData(pageResult.getContent());

        return ApiResponse.<vn.sep490.backend.dto.response.PageResponse<vn.sep490.backend.dto.response.ManagerProfileResponse>>builder()
                .result(pageResponse)
                .build();
    }

    @Operation(summary = "Lấy chi tiết hồ sơ")
    @GetMapping("/{id}")
    public ApiResponse<LearnerProfileResponse> getProfile(@PathVariable int id) {
        return ApiResponse.<LearnerProfileResponse>builder()
                .result(learnerProfileService.getProfile(id))
                .build();
    }

    @Operation(summary = "Trích xuất thông tin từ VNeID")
    @GetMapping("/{id}/extract-vneid")
    public ApiResponse<vn.sep490.backend.dto.response.VneidExtractionResponse> extractVneid(@PathVariable int id) {
        return ApiResponse.<vn.sep490.backend.dto.response.VneidExtractionResponse>builder()
                .result(learnerProfileService.extractVneid(id))
                .build();
    }

    @Operation(summary = "Lưu ảnh chân dung")
    @PostMapping("/{id}/portrait")
    public ApiResponse<Void> updatePortrait(
            @PathVariable("id") int id,
            @RequestBody java.util.Map<String, String> payload) {
        System.out.println(">>> updatePortrait API called for profileId: " + id);
        try {
            learnerProfileService.updatePortrait(id, payload.get("portraitImage"));
            System.out.println(">>> updatePortrait API succeeded for profileId: " + id);
        } catch (Exception e) {
            System.err.println(">>> updatePortrait API FAILED for profileId: " + id);
            e.printStackTrace();
            throw e;
        }
        return ApiResponse.<Void>builder().build();
    }

    @Operation(summary = "Phê duyệt hồ sơ")
    @PostMapping("/{id}/approve")
    public ApiResponse<LearnerProfileResponse> approveProfile(
            @PathVariable int id,
            @Valid @RequestBody ProfileApproveRequest request) {
        return ApiResponse.<LearnerProfileResponse>builder()
                .result(learnerProfileService.approveProfile(id, request))
                .build();
    }

    @Operation(summary = "Từ chối hồ sơ")
    @PostMapping("/{id}/reject")
    public ApiResponse<LearnerProfileResponse> rejectProfile(
            @PathVariable int id,
            @Valid @RequestBody ProfileRejectRequest request) {
        return ApiResponse.<LearnerProfileResponse>builder()
                .result(learnerProfileService.rejectProfile(id, request))
                .build();
    }
}
