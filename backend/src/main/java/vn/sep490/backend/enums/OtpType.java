package vn.sep490.backend.enums;

public enum OtpType {
    REGISTER,           // Mã OTP dùng để xác thực đăng ký
    LOGIN,              // Mã OTP dùng để đăng nhập (nếu có 2FA)
    FORGOT_PASSWORD     // Mã OTP dùng để cấp lại mật khẩu
}