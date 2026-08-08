package vn.sep490.backend.enums;

public enum FaqStatus {
    PENDING_REVIEW, // Chờ Sale lọc nội dung
    REJECTED,       // Sale loại bỏ (do spam/thiếu văn hóa)
    PENDING_ANSWER, // Sale duyệt, đẩy lên Manager chờ trả lời
    PUBLISHED,      // Manager đã trả lời và cho hiển thị lên web
    HIDDEN          // Manager trả lời nhưng ẩn đi, chỉ lưu nội bộ
}