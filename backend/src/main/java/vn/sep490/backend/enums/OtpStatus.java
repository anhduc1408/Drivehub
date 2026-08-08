package vn.sep490.backend.enums;

public enum OtpStatus {
    PENDING,    // Mã vừa tạo, đang chờ nhập
    VERIFIED,   // Đã nhập đúng
    EXPIRED     // Đã hết hạn (quá thời gian hoặc nhập sai quá số lần)
}