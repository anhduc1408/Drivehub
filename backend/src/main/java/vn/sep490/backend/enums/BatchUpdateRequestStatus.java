package vn.sep490.backend.enums;

public enum BatchUpdateRequestStatus {
    PENDING,    // Đang chờ Owner duyệt
    APPROVED,   // Owner đã duyệt
    REJECTED,   // Owner đã từ chối
    CANCELED    // Manager đã rút lại yêu cầu
}
