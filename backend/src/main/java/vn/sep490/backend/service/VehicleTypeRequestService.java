package vn.sep490.backend.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.VehicleTypeRequestSubmit;
import vn.sep490.backend.dto.response.VehicleTypeRequestResponse;
import vn.sep490.backend.enums.RequestStatus;

public interface VehicleTypeRequestService {

    // Giảng viên gửi yêu cầu xác nhận loại xe cho buổi đã dạy
    VehicleTypeRequestResponse submitRequest(VehicleTypeRequestSubmit request, String instructorEmail);

    // Giảng viên xem lịch sử yêu cầu của mình
    Page<VehicleTypeRequestResponse> getMyRequests(String instructorEmail, Pageable pageable);

    // Owner xem danh sách (có thể lọc theo status)
    Page<VehicleTypeRequestResponse> getAllRequests(RequestStatus status, Pageable pageable);

    // Owner phê duyệt
    VehicleTypeRequestResponse approve(Long requestId, String ownerEmail);

    // Owner từ chối
    VehicleTypeRequestResponse reject(Long requestId, String rejectReason, String ownerEmail);

    // Lấy yêu cầu mới nhất theo bookingId (để hiển thị trạng thái trên modal)
    VehicleTypeRequestResponse getLatestByBookingId(Long bookingId);
}
