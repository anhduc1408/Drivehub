package vn.sep490.backend.enums;

public enum RegistrationStatus {
    PENDING, // Hồ sơ mới tạo, chờ duyệt giấy tờ
    APPROVED, // Hồ sơ hợp lệ
    REJECTED, // Hồ sơ bị từ chối
    STUDYING_INTERNAL // Đang học nội bộ (sau khi thanh toán)
}