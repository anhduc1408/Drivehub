import httpClient from '@/lib/httpClient';
import type {
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
  NotificationCampaign,
  UserNotification,
  NotificationRequest,
  UserLookupResponse,
  RoleLookupResponse,
  CourseLookupResponse,
  BatchLookupResponse,
} from '@/types';

// ============================================================
// BACKEND PAGE RESPONSE TYPE (Java PageResponse)
// ============================================================
interface BackendPageResponse<T> {
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalElements: number;
  data: T[];
}

// ============================================================
// NOTIFICATION SERVICE
// ============================================================

export const notificationService = {
  /** Gửi thông báo (yêu cầu MANAGER/OWNER) */
  async send(data: NotificationRequest): Promise<NotificationCampaign> {
    const res = await httpClient.post<ApiResponse<NotificationCampaign>>('/notifications/send', data);
    return res.data.result;
  },

  /** Lấy lịch sử campaign đã gửi (yêu cầu MANAGER/OWNER) */
  async getCampaigns(params?: { page?: number; size?: number }): Promise<BackendPageResponse<NotificationCampaign>> {
    const res = await httpClient.get<ApiResponse<BackendPageResponse<NotificationCampaign>>>('/notifications/campaigns', {
      params,
    });
    return res.data.result;
  },

  /** Lấy danh sách thông báo của tôi, lọc theo role portal đang dùng */
  async getMyNotifications(params?: { page?: number; size?: number; viewRole?: string }): Promise<BackendPageResponse<UserNotification>> {
    const res = await httpClient.get<ApiResponse<BackendPageResponse<UserNotification>>>('/notifications/me', { params });
    return res.data.result;
  },

  /** Lấy số lượng thông báo chưa đọc, lọc theo role portal */
  async getUnreadCount(viewRole?: string): Promise<number> {
    const res = await httpClient.get<ApiResponse<{ unreadCount: number }>>('/notifications/unread-count', {
      params: viewRole ? { viewRole } : {},
    });
    return res.data.result.unreadCount;
  },

  /** Đánh dấu thông báo là đã đọc */
  async markAsRead(id: number): Promise<void> {
    await httpClient.put(`/notifications/${id}/read`);
  },

  // ─── Lookup APIs ────────────────────────────────────────────

  /** Tìm kiếm user theo email hoặc tên */
  async searchUsers(search: string): Promise<UserLookupResponse[]> {
    const res = await httpClient.get<ApiResponse<UserLookupResponse[]>>('/notifications/lookup/users', {
      params: { search },
    });
    return res.data.result;
  },

  /** Lấy danh sách role (trừ USER, GUEST) */
  async getRoles(): Promise<RoleLookupResponse[]> {
    const res = await httpClient.get<ApiResponse<RoleLookupResponse[]>>('/notifications/lookup/roles');
    return res.data.result;
  },

  /** Lấy danh sách course đang PUBLISHED */
  async getCourses(): Promise<CourseLookupResponse[]> {
    const res = await httpClient.get<ApiResponse<CourseLookupResponse[]>>('/notifications/lookup/courses');
    return res.data.result;
  },

  /** Lấy danh sách batch (optional filter by courseId) */
  async getBatches(courseId?: number): Promise<BatchLookupResponse[]> {
    const res = await httpClient.get<ApiResponse<BatchLookupResponse[]>>('/notifications/lookup/batches', {
      params: courseId ? { courseId } : {},
    });
    return res.data.result;
  },
};

