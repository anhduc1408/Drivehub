import httpClient from '@/lib/httpClient';
import type { ApiResponse, User, PageResponse, PaginationParams, UserRegisterRequest } from '@/types';

// ============================================================
// USER SERVICE
// ============================================================

export interface UpdateUserRequest {
  fullName?: string;
  phone?: string;
  address?: string;
  dob?: string;
  gender?: string;
  avatarUrl?: string;
}

export const userService = {
  /** Đăng ký tài khoản mới */
  async register(data: UserRegisterRequest): Promise<User> {
    const res = await httpClient.post<ApiResponse<User>>('/users/register', data);
    return res.data.result;
  },

  /** Tạo tài khoản mới bởi Owner */
  async createUser(data: UserRegisterRequest & { roles: string[] }): Promise<User> {
    const res = await httpClient.post<ApiResponse<User>>('/users', data);
    return res.data.result;
  },

  /** Lấy thông tin user hiện tại */
  async getMe(): Promise<User> {
    const res = await httpClient.get<ApiResponse<User>>('/users/me');
    return res.data.result;
  },

  /** Lấy danh sách giảng viên */
  async getInstructors(): Promise<User[]> {
    const res = await httpClient.get<ApiResponse<User[]>>('/users/instructors');
    return res.data.result;
  },

  /** Lấy danh sách users */
  async getUsers(params?: PaginationParams & { search?: string; role?: string }): Promise<PageResponse<User>> {
    const res = await httpClient.get<ApiResponse<PageResponse<User>>>('/users', { params });
    return res.data.result;
  },

  /** Lấy user theo id */
  async getUserById(id: number): Promise<User> {
    const res = await httpClient.get<ApiResponse<User>>(`/users/${id}`);
    return res.data.result;
  },

  /** Cập nhật user */
  async updateUser(id: number, data: UpdateUserRequest): Promise<User> {
    const res = await httpClient.put<ApiResponse<User>>(`/users/${id}`, data);
    return res.data.result;
  },

  /** Thay đổi role user */
  async changeRole(id: number, roles: string[]): Promise<User> {
    const res = await httpClient.patch<ApiResponse<User>>(`/users/${id}/roles`, { roles });
    return res.data.result;
  },

  /** Khóa / mở khóa tài khoản */
  async toggleLock(id: number, locked: boolean): Promise<User> {
    const res = await httpClient.patch<ApiResponse<User>>(`/users/${id}/lock`, { locked });
    return res.data.result;
  },

  /** Vô hiệu hóa tài khoản */
  async deactivateUser(id: number): Promise<User> {
    const res = await httpClient.put<ApiResponse<User>>(`/users/${id}/deactivate`);
    return res.data.result;
  },

  /** Kích hoạt tài khoản */
  async activateUser(id: number): Promise<User> {
    const res = await httpClient.put<ApiResponse<User>>(`/users/${id}/activate`);
    return res.data.result;
  },

  /** Upload avatar */
  async uploadAvatar(id: number, file: File): Promise<{ url: string }> {
    const form = new FormData();
    form.append('file', file);
    const res = await httpClient.post<ApiResponse<string>>('/uploads/image', form);
    return { url: res.data.result };
  },
};
