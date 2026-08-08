// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/controller/DatCompletionController.java
package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.DatCompletionRequestDto;
import vn.sep490.backend.dto.request.RejectDatRequestDto;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.DatCompletionResponseDto;
import vn.sep490.backend.dto.response.LearnerSearchResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.enums.RequestStatus;
import vn.sep490.backend.service.DatCompletionService;

@RestController
@RequestMapping("/api/v1/dat-completion-requests")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "DAT Completion Requests")
public class DatCompletionController {

    private final DatCompletionService datCompletionService;

    @Operation(summary = "Tìm kiếm học viên theo ID, email hoặc SĐT và trả về đăng ký đang hoạt động (Yêu cầu INSTRUCTOR)")
    @GetMapping("/search-learner")
    public ApiResponse<LearnerSearchResponse> searchLearner(@RequestParam String query) {
        LearnerSearchResponse response = datCompletionService.searchLearner(query);
        return ApiResponse.<LearnerSearchResponse>builder()
                .result(response)
                .success(true)
                .build();
    }

    @Operation(summary = "Tạo yêu cầu xác nhận hoàn thành DAT Đường Trường gửi tới Manager (Yêu cầu INSTRUCTOR)")
    @PostMapping
    public ApiResponse<DatCompletionResponseDto> createRequest(@RequestBody @Valid DatCompletionRequestDto request) {
        DatCompletionResponseDto response = datCompletionService.createRequest(request);
        return ApiResponse.<DatCompletionResponseDto>builder()
                .result(response)
                .success(true)
                .message("Gửi yêu cầu hoàn thành DAT thành công.")
                .build();
    }

    @Operation(summary = "Lấy danh sách các yêu cầu DAT do chính giảng viên hiện tại tạo (Yêu cầu INSTRUCTOR)")
    @GetMapping("/my")
    public ApiResponse<PageResponse<DatCompletionResponseDto>> getInstructorRequests(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String direction) {
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by(dir, sortBy));
        PageResponse<DatCompletionResponseDto> response = datCompletionService.getInstructorRequests(pageable);
        return ApiResponse.<PageResponse<DatCompletionResponseDto>>builder()
                .result(response)
                .success(true)
                .build();
    }

    @Operation(summary = "Lấy danh sách tất cả các yêu cầu DAT (Yêu cầu MANAGER)")
    @GetMapping
    public ApiResponse<PageResponse<DatCompletionResponseDto>> getAllRequests(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) RequestStatus status,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String direction) {
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by(dir, sortBy));
        PageResponse<DatCompletionResponseDto> response = datCompletionService.getAllRequests(search, status, pageable);
        return ApiResponse.<PageResponse<DatCompletionResponseDto>>builder()
                .result(response)
                .success(true)
                .build();
    }

    @Operation(summary = "Phê duyệt yêu cầu hoàn thành DAT (Yêu cầu MANAGER)")
    @PutMapping("/{id}/approve")
    public ApiResponse<DatCompletionResponseDto> approveRequest(@PathVariable Long id) {
        DatCompletionResponseDto response = datCompletionService.approveRequest(id);
        return ApiResponse.<DatCompletionResponseDto>builder()
                .result(response)
                .success(true)
                .message("Đã duyệt yêu cầu hoàn thành DAT học viên thành công.")
                .build();
    }

    @Operation(summary = "Từ chối yêu cầu hoàn thành DAT kèm lý do (Yêu cầu MANAGER)")
    @PutMapping("/{id}/reject")
    public ApiResponse<DatCompletionResponseDto> rejectRequest(
            @PathVariable Long id,
            @RequestBody @Valid RejectDatRequestDto dto) {
        DatCompletionResponseDto response = datCompletionService.rejectRequest(id, dto);
        return ApiResponse.<DatCompletionResponseDto>builder()
                .result(response)
                .success(true)
                .message("Đã từ chối yêu cầu hoàn thành DAT học viên thành công.")
                .build();
    }
}
