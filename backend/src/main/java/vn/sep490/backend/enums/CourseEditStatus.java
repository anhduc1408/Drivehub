package vn.sep490.backend.enums;

public enum CourseEditStatus {
    NONE,               // Không có thay đổi
    PENDING_UPDATE,     // Chờ duyệt cập nhật
    PENDING_DEACTIVATE, // Chờ duyệt dừng
    EDITING_DRAFT       // Đang chỉnh sửa (bản nháp cập nhật)
}
