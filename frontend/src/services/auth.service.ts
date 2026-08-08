import httpClient from '@/lib/httpClient';
import type { ApiResponse, LoginRequest, LoginResponse, ForgotPasswordRequest, ResetPasswordRequest, GoogleLoginRequest } from '@/types';

// ============================================================
// AUTH SERVICE
// ============================================================

export const authService = {
  /** Đăng nhập */
  async login(data: LoginRequest): Promise<LoginResponse> {
    const res = await httpClient.post<ApiResponse<LoginResponse>>('/auth/token', data);
    return res.data.result;
  },

  /** Đăng nhập bằng Google */
  async loginWithGoogle(data: GoogleLoginRequest): Promise<LoginResponse> {
    const res = await httpClient.post<ApiResponse<LoginResponse>>('/auth/google', data);
    return res.data.result;
  },

  /** Gửi mã OTP đăng ký */
  async sendOtp(email: string): Promise<string> {
    const res = await httpClient.post<ApiResponse<string>>('/otp/send', { email });
    return res.data.result;
  },

  /** Kiểm tra token */
  async introspect(token: string): Promise<{ valid: boolean }> {
    const res = await httpClient.post<ApiResponse<{ valid: boolean }>>('/auth/introspect', { token });
    return res.data.result;
  },

  /** Làm mới token */
  async refreshToken(token: string): Promise<LoginResponse> {
    const res = await httpClient.post<ApiResponse<LoginResponse>>('/auth/refresh', { token });
    return res.data.result;
  },

  /** Đăng xuất */
  async logout(accessToken: string, refreshToken: string): Promise<void> {
    await httpClient.post('/auth/logout', { accessToken, refreshToken });
  },

  /** Quên mật khẩu */
  async forgotPassword(data: ForgotPasswordRequest): Promise<string> {
    const res = await httpClient.post<ApiResponse<string>>('/auth/forgot-password', data);
    return res.data.result;
  },

  /** Đặt lại mật khẩu */
  async resetPassword(data: ResetPasswordRequest): Promise<string> {
    const res = await httpClient.post<ApiResponse<string>>('/auth/reset-password', data);
    return res.data.result;
  },
};
