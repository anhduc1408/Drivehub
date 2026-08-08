package vn.sep490.backend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.RejectCancelRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.CancelRequestResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.CancelRequestService;

@RestController
@RequestMapping("/api/v1/cancellations")
@RequiredArgsConstructor
public class CancelRequestController {

    private final CancelRequestService cancelRequestService;

    @GetMapping("/pending")
    public ApiResponse<PageResponse<CancelRequestResponse>> getPendingRequests(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Page<CancelRequestResponse> pageData = cancelRequestService.getPendingRequests(page, size);

        PageResponse<CancelRequestResponse> pageResponse = new PageResponse<>();
        pageResponse.setPageNumber(page);
        pageResponse.setPageSize(size);
        pageResponse.setTotalPages(pageData.getTotalPages());
        pageResponse.setTotalElements(pageData.getTotalElements());
        pageResponse.setData(pageData.getContent());

        ApiResponse<PageResponse<CancelRequestResponse>> apiResponse = new ApiResponse<>();
        apiResponse.setCode(1000);
        apiResponse.setMessage("Lấy danh sách yêu cầu hủy thành công");
        apiResponse.setResult(pageResponse);
        return apiResponse;
    }

    /** Lấy tất cả đơn hủy của instructor (mọi trạng thái) */
    @GetMapping("/all")
    public ApiResponse<PageResponse<CancelRequestResponse>> getAllRequests(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {

        Page<CancelRequestResponse> pageData = cancelRequestService.getAllRequests(page, size);

        PageResponse<CancelRequestResponse> pageResponse = new PageResponse<>();
        pageResponse.setPageNumber(page);
        pageResponse.setPageSize(size);
        pageResponse.setTotalPages(pageData.getTotalPages());
        pageResponse.setTotalElements(pageData.getTotalElements());
        pageResponse.setData(pageData.getContent());

        ApiResponse<PageResponse<CancelRequestResponse>> apiResponse = new ApiResponse<>();
        apiResponse.setCode(1000);
        apiResponse.setMessage("Lấy tất cả yêu cầu hủy thành công");
        apiResponse.setResult(pageResponse);
        return apiResponse;
    }

    /** Đếm số đơn PENDING – dùng cho sidebar badge realtime */
    @GetMapping("/pending-count")
    public ApiResponse<Long> getPendingCount() {
        long count = cancelRequestService.getPendingCount();
        ApiResponse<Long> apiResponse = new ApiResponse<>();
        apiResponse.setCode(1000);
        apiResponse.setMessage("OK");
        apiResponse.setResult(count);
        return apiResponse;
    }

    @PatchMapping("/{id}/approve")
    public ApiResponse<CancelRequestResponse> approveCancelRequest(@PathVariable Long id) {
        CancelRequestResponse response = cancelRequestService.approveCancelRequest(id);
        
        ApiResponse<CancelRequestResponse> apiResponse = new ApiResponse<>();
        apiResponse.setCode(1000);
        apiResponse.setMessage("Đã chấp nhận yêu cầu hủy");
        apiResponse.setResult(response);
        return apiResponse;
    }

    @PatchMapping("/{id}/reject")
    public ApiResponse<CancelRequestResponse> rejectCancelRequest(
            @PathVariable Long id,
            @RequestBody @Valid RejectCancelRequest request) {
        CancelRequestResponse response = cancelRequestService.rejectCancelRequest(id, request.reason());
        
        ApiResponse<CancelRequestResponse> apiResponse = new ApiResponse<>();
        apiResponse.setCode(1000);
        apiResponse.setMessage("Đã từ chối yêu cầu hủy");
        apiResponse.setResult(response);
        return apiResponse;
    }
}
