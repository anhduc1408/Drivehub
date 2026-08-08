package vn.sep490.backend.dto.response;

import lombok.Builder;
import lombok.Data;
import vn.sep490.backend.enums.RequestStatus;
import vn.sep490.backend.enums.VehicleType;

import java.time.LocalDateTime;

@Data
@Builder
public class VehicleTypeRequestResponse {
    private Long vehicleTypeRequestId;

    // Thông tin buổi dạy
    private Long bookingId;
    private String bookingDate;
    private Integer timeSlot;
    private String learnerName;
    private String learnerPhone;

    // Thông tin giảng viên (Owner xem)
    private Integer instructorId;
    private String instructorName;
    private String instructorEmail;

    // Loại xe yêu cầu
    private VehicleType requestedType;
    private String requestedTypeLabel;   // "Xe Trung tâm" hoặc "Xe Cá nhân"

    // Loại xe hiện tại trên booking
    private VehicleType currentVehicleType;

    // Trạng thái yêu cầu
    private RequestStatus status;

    // Ghi chú / lý do từ chối
    private String note;
    private String rejectReason;

    // Thông tin phê duyệt
    private String reviewedByName;
    private LocalDateTime reviewedAt;
    private LocalDateTime createdAt;
}
