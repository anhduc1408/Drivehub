package vn.sep490.backend.enums;

public enum TargetType {
    ALL,            // Gửi toàn hệ thống
    ROLE,           // Gửi theo nhóm quyền (VD: Chỉ gửi cho INSTRUCTOR)
    BATCH,          // Gửi theo đợt học (VD: Thông báo lịch thi cho Batch_A)
    COURSE,         // Gửi theo hạng bằng (VD: A1, B1, B2)
    INDIVIDUAL      // Gửi đích danh cho 1 user cụ thể
}