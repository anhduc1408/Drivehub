package vn.sep490.backend.enums;

public enum LeadStatus {
    NEW,            // Khách hàng mới, chưa liên hệ
    CONTACTED,      // Đã gọi/liên hệ
    INTERESTED,     // Có quan tâm nhưng chưa chốt
    CONVERTED,      // Đã chuyển đổi thành học viên thành công
    DEAD            // Không có nhu cầu / Từ chối
}