package vn.sep490.backend.enums;

public enum BatchStatus {
    DRAFTING,           // Bản nháp
    PENDING_APPROVAL,   // Chờ duyệt
    OPEN,               // Đang mở (đã duyệt, sẵn sàng hoạt động)
    LOCKED,             // Đã chốt hồ sơ (bất biến)
    DEACTIVATED,        // Đã đóng
    REJECTED            // Bị từ chối
}