package vn.sep490.backend.enums;

public enum CourseStatus {
    DRAFT, // Bản nháp
    PENDING_APPROVAL, // Chờ duyệt tạo mới
    PUBLISHED, // Đã duyệt (Đang hoạt động)
    REJECTED, // Bị từ chối
    DEACTIVATED // Đã dừng tuyển sinh
}