package vn.sep490.backend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.VehicleTypeRequestSubmit;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.VehicleTypeRequestResponse;
import vn.sep490.backend.enums.RequestStatus;
import vn.sep490.backend.service.VehicleTypeRequestService;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/vehicle-type-requests")
@RequiredArgsConstructor
public class VehicleTypeRequestController {

    private final VehicleTypeRequestService vehicleTypeRequestService;

    /**
     * Giảng viên gửi yêu cầu xác nhận loại xe cho buổi đã dạy
     */
    @PostMapping
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<ApiResponse<VehicleTypeRequestResponse>> submitRequest(
            @Valid @RequestBody VehicleTypeRequestSubmit request,
            Principal principal) {

        VehicleTypeRequestResponse response = vehicleTypeRequestService.submitRequest(request, principal.getName());
        return ResponseEntity.ok(ApiResponse.<VehicleTypeRequestResponse>builder()
                .code(200)
                .message("Gửi yêu cầu xác nhận loại xe thành công")
                .result(response)
                .build());
    }

    /**
     * Giảng viên xem lịch sử yêu cầu của mình
     */
    @GetMapping("/my")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<ApiResponse<Page<VehicleTypeRequestResponse>>> getMyRequests(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Principal principal) {

        Pageable pageable = PageRequest.of(page, size);
        Page<VehicleTypeRequestResponse> result = vehicleTypeRequestService.getMyRequests(principal.getName(), pageable);
        return ResponseEntity.ok(ApiResponse.<Page<VehicleTypeRequestResponse>>builder()
                .code(200)
                .result(result)
                .build());
    }

    /**
     * Lấy yêu cầu mới nhất theo bookingId (hiển thị trạng thái trên modal)
     */
    @GetMapping("/by-booking/{bookingId}")
    @PreAuthorize("hasAnyRole('INSTRUCTOR', 'OWNER')")
    public ResponseEntity<ApiResponse<VehicleTypeRequestResponse>> getLatestByBookingId(
            @PathVariable Long bookingId) {

        VehicleTypeRequestResponse response = vehicleTypeRequestService.getLatestByBookingId(bookingId);
        return ResponseEntity.ok(ApiResponse.<VehicleTypeRequestResponse>builder()
                .code(200)
                .result(response)
                .build());
    }

    /**
     * Owner xem danh sách tất cả yêu cầu (lọc theo status nếu có)
     */
    @GetMapping
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<Page<VehicleTypeRequestResponse>>> getAllRequests(
            @RequestParam(required = false) RequestStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        Pageable pageable = PageRequest.of(page, size);
        Page<VehicleTypeRequestResponse> result = vehicleTypeRequestService.getAllRequests(status, pageable);
        return ResponseEntity.ok(ApiResponse.<Page<VehicleTypeRequestResponse>>builder()
                .code(200)
                .result(result)
                .build());
    }

    /**
     * Owner phê duyệt yêu cầu
     */
    @PatchMapping("/{requestId}/approve")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<VehicleTypeRequestResponse>> approve(
            @PathVariable Long requestId,
            Principal principal) {

        VehicleTypeRequestResponse response = vehicleTypeRequestService.approve(requestId, principal.getName());
        return ResponseEntity.ok(ApiResponse.<VehicleTypeRequestResponse>builder()
                .code(200)
                .message("Đã phê duyệt yêu cầu xác nhận loại xe")
                .result(response)
                .build());
    }

    /**
     * Owner từ chối yêu cầu
     */
    @PatchMapping("/{requestId}/reject")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<VehicleTypeRequestResponse>> reject(
            @PathVariable Long requestId,
            @RequestBody Map<String, String> body,
            Principal principal) {

        String rejectReason = body.getOrDefault("rejectReason", "");
        VehicleTypeRequestResponse response = vehicleTypeRequestService.reject(requestId, rejectReason, principal.getName());
        return ResponseEntity.ok(ApiResponse.<VehicleTypeRequestResponse>builder()
                .code(200)
                .message("Đã từ chối yêu cầu xác nhận loại xe")
                .result(response)
                .build());
    }
}
