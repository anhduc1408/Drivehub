package vn.sep490.backend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.request.LearnerProgressManualRequest;
import vn.sep490.backend.dto.response.LearnerProgressResultResponse;
import vn.sep490.backend.service.LearnerProgressService;

import java.util.List;

import vn.sep490.backend.dto.response.BulkJobResponse;

@RestController
@RequestMapping("/api/v1/manager/learner-progress")
@RequiredArgsConstructor
public class LearnerProgressController {

    private final LearnerProgressService service;

    @PostMapping("/manual")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ApiResponse<List<LearnerProgressResultResponse>> updateManualProgress(
            @Valid @RequestBody LearnerProgressManualRequest request) {
        return ApiResponse.<List<LearnerProgressResultResponse>>builder()
                .result(service.updateManualProgress(request))
                .build();
    }

    @PostMapping(value = "/bulk", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ApiResponse<BulkJobResponse> updateBulkProgress(
            @RequestParam("progressSettingId") Long progressSettingId,
            @RequestParam("courseIds") List<Long> courseIds,
            @RequestPart("file") MultipartFile file) {
        return ApiResponse.<BulkJobResponse>builder()
                .result(service.updateBulkProgress(progressSettingId, courseIds, file))
                .build();
    }

    @GetMapping("/bulk/status/{jobId}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ApiResponse<BulkJobResponse> getBulkJobStatus(@PathVariable String jobId) {
        return ApiResponse.<BulkJobResponse>builder()
                .result(service.getBulkJobStatus(jobId))
                .build();
    }
}
