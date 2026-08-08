package vn.sep490.backend.service;

public interface OtpService {
    void sendOtp(String email);
    void verifyOtp(String email, String otpCode);
}