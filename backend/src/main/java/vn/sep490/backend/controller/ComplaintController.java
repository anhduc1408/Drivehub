package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.ComplaintRequestDto;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.ComplaintResponseDto;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.enums.RequestStatus;
import vn.sep490.backend.service.ComplaintService;

@RestController
@RequestMapping("/api/v1/complaints")
@RequiredArgsConstructor
@Tag(name = "Complaint API", description = "Quản lý đơn khiếu nại của người dùng")
public class ComplaintController {

    private final ComplaintService complaintService;

    @Operation(summary = "Tạo đơn khiếu nại mới")
    @PostMapping
    public ApiResponse<ComplaintResponseDto> createComplaint(@RequestBody @Valid ComplaintRequestDto dto) {
        ComplaintResponseDto response = complaintService.createComplaint(dto);
        return ApiResponse.<ComplaintResponseDto>builder()
                .code(1000)
                .message("Gửi đơn khiếu nại thành công")
                .result(response)
                .build();
    }

    @Operation(summary = "Lấy danh sách đơn khiếu nại của tôi")
    @GetMapping("/my")
    public ApiResponse<PageResponse<ComplaintResponseDto>> getMyComplaints(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page - 1, size);
        PageResponse<ComplaintResponseDto> response = complaintService.getMyComplaints(pageable);
        return ApiResponse.<PageResponse<ComplaintResponseDto>>builder()
                .code(1000)
                .message("Success")
                .result(response)
                .build();
    }

    @Operation(summary = "Lấy tất cả đơn khiếu nại (Yêu cầu MANAGER hoặc OWNER)")
    @GetMapping
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER')")
    public ApiResponse<PageResponse<ComplaintResponseDto>> getAllComplaints(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) RequestStatus status) {
        Pageable pageable = PageRequest.of(page - 1, size);
        PageResponse<ComplaintResponseDto> response = complaintService.getAllComplaints(pageable, status);
        return ApiResponse.<PageResponse<ComplaintResponseDto>>builder()
                .code(1000)
                .message("Lấy danh sách đơn khiếu nại thành công")
                .result(response)
                .build();
    }

    @Operation(summary = "Phê duyệt đơn khiếu nại")
    @PutMapping("/{id}/approve")
    @PreAuthorize("hasRole('MANAGER')")
    public ApiResponse<ComplaintResponseDto> approveComplaint(
            @PathVariable Long id,
            @RequestBody @Valid vn.sep490.backend.dto.request.ProcessComplaintRequestDto dto) {
        ComplaintResponseDto response = complaintService.approveComplaint(id, dto);
        return ApiResponse.<ComplaintResponseDto>builder()
                .code(1000)
                .message("Xử lý đơn thành công!")
                .result(response)
                .build();
    }

    @Operation(summary = "Từ chối đơn khiếu nại")
    @PutMapping("/{id}/reject")
    @PreAuthorize("hasRole('MANAGER')")
    public ApiResponse<ComplaintResponseDto> rejectComplaint(
            @PathVariable Long id,
            @RequestBody @Valid vn.sep490.backend.dto.request.ProcessComplaintRequestDto dto) {
        ComplaintResponseDto response = complaintService.rejectComplaint(id, dto);
        return ApiResponse.<ComplaintResponseDto>builder()
                .code(1000)
                .message("Đã từ chối đơn!")
                .result(response)
                .build();
    }
}
