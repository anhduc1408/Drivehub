// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\controller\LatePaymentRequestController.java
package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import vn.sep490.backend.dto.request.LatePaymentRequestDto;
import vn.sep490.backend.dto.request.RejectLatePaymentRequestDto;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.LatePaymentResponseDto;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.LatePaymentRequestService;

@RestController
@RequestMapping("/api/v1/late-payment-requests")
@RequiredArgsConstructor
@Tag(name = "Late Payment Request API", description = "Quản lý các yêu cầu gia hạn học phí của học viên")
public class LatePaymentRequestController {

    private final LatePaymentRequestService latePaymentRequestService;

    @Operation(summary = "Tạo yêu cầu gia hạn nộp học phí mới (Yêu cầu LEARNER)")
    @PostMapping
    public ApiResponse<LatePaymentResponseDto> createRequest(@RequestBody @Valid LatePaymentRequestDto requestDto) {
        LatePaymentResponseDto response = latePaymentRequestService.createRequest(requestDto);
        return ApiResponse.<LatePaymentResponseDto>builder()
                .code(1000)
                .message("Tạo yêu cầu gia hạn học phí thành công")
                .result(response)
                .build();
    }

    @Operation(summary = "Lấy danh sách yêu cầu gia hạn học phí của tôi (Yêu cầu LEARNER)")
    @GetMapping("/my")
    public ApiResponse<PageResponse<LatePaymentResponseDto>> getMyRequests(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page - 1, size);
        PageResponse<LatePaymentResponseDto> response = latePaymentRequestService.getMyRequests(pageable);
        return ApiResponse.<PageResponse<LatePaymentResponseDto>>builder()
                .code(1000)
                .message("Success")
                .result(response)
                .build();
    }

    @Operation(summary = "Lấy tất cả yêu cầu gia hạn học phí (Yêu cầu MANAGER)")
    @GetMapping
    @PreAuthorize("hasRole('MANAGER')")
    public ApiResponse<PageResponse<LatePaymentResponseDto>> getAllRequests(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page - 1, size);
        PageResponse<LatePaymentResponseDto> response = latePaymentRequestService.getAllRequests(pageable);
        return ApiResponse.<PageResponse<LatePaymentResponseDto>>builder()
                .code(1000)
                .message("Lấy danh sách yêu cầu thành công")
                .result(response)
                .build();
    }

    @Operation(summary = "Phê duyệt yêu cầu gia hạn học phí (Yêu cầu MANAGER)")
    @PutMapping("/{id}/approve")
    @PreAuthorize("hasRole('MANAGER')")
    public ApiResponse<LatePaymentResponseDto> approveRequest(@PathVariable Long id) {
        LatePaymentResponseDto response = latePaymentRequestService.approveRequest(id);
        return ApiResponse.<LatePaymentResponseDto>builder()
                .code(1000)
                .message("Đã chấp thuận yêu cầu gia hạn")
                .result(response)
                .build();
    }

    @Operation(summary = "Từ chối yêu cầu gia hạn học phí (Yêu cầu MANAGER)")
    @PutMapping("/{id}/reject")
    @PreAuthorize("hasRole('MANAGER')")
    public ApiResponse<LatePaymentResponseDto> rejectRequest(
            @PathVariable Long id,
            @RequestBody @Valid RejectLatePaymentRequestDto dto) {
        LatePaymentResponseDto response = latePaymentRequestService.rejectRequest(id, dto);
        return ApiResponse.<LatePaymentResponseDto>builder()
                .code(1000)
                .message("Đã từ chối yêu cầu gia hạn")
                .result(response)
                .build();
    }
}
