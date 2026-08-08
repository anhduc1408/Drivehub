// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\controller\ScheduleSwapController.java
package vn.sep490.backend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.ScheduleSwapRequestDto;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.ScheduleSwapResponseDto;
import vn.sep490.backend.service.ScheduleSwapService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/schedule-swaps")
@RequiredArgsConstructor
public class ScheduleSwapController {

    private final ScheduleSwapService scheduleSwapService;

    @PostMapping
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ApiResponse<ScheduleSwapResponseDto> createSwapRequest(
            @RequestBody @Valid ScheduleSwapRequestDto request
    ) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();

        ScheduleSwapResponseDto result = scheduleSwapService.createSwapRequest(request, username);

        return ApiResponse.<ScheduleSwapResponseDto>builder()
                .result(result)
                .message("Tạo yêu cầu đổi lịch thành công")
                .build();
    }

    @GetMapping("/pending")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ApiResponse<List<ScheduleSwapResponseDto>> getPendingRequests() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();

        List<ScheduleSwapResponseDto> result = scheduleSwapService.getPendingRequests(username);

        return ApiResponse.<List<ScheduleSwapResponseDto>>builder()
                .result(result)
                .message("Lấy danh sách yêu cầu đang chờ thành công")
                .build();
    }

    @PutMapping("/{id}/approve")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ApiResponse<Void> approveSwapRequest(@PathVariable Long id) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();

        scheduleSwapService.approveSwapRequest(id, username);

        return ApiResponse.<Void>builder()
                .message("Phê duyệt yêu cầu đổi lịch thành công")
                .build();
    }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ApiResponse<Void> rejectSwapRequest(
            @PathVariable Long id,
            @RequestBody @Valid vn.sep490.backend.dto.request.RejectSwapRequestDto request
    ) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();

        scheduleSwapService.rejectSwapRequest(id, request.reason(), username);

        return ApiResponse.<Void>builder()
                .message("Từ chối yêu cầu đổi lịch thành công")
                .build();
    }
}
