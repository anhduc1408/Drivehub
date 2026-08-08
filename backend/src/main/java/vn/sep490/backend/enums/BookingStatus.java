package vn.sep490.backend.enums;

public enum BookingStatus {
    BOOKED,          // Đã đặt lịch thành công
    PENDING_CANCEL,  // Học viên xin hủy sát giờ, chờ giáo viên duyệt
    CANCELLED,       // Đã hủy ca
    COMPLETED,       // Đã hoàn thành (chạy ngầm cập nhật)
    NO_SHOW          // Bị giáo viên đánh vắng
}