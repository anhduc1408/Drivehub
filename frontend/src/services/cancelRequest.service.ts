import httpClient from '@/lib/httpClient';
import { ApiResponse, PageResponse } from '@/types';
import { CancelRequestResponse, RejectCancelRequest } from '@/types/cancelRequest';

export const cancelRequestService = {
  getPendingRequests: async (page = 0, size = 20): Promise<ApiResponse<PageResponse<CancelRequestResponse>>> => {
    const res = await httpClient.get<ApiResponse<PageResponse<CancelRequestResponse>>>('/cancellations/pending', { params: { page, size } });
    return res.data;
  },

  /** Lấy tất cả đơn (mọi trạng thái) của instructor đang đăng nhập */
  getAllRequests: async (page = 0, size = 50): Promise<ApiResponse<PageResponse<CancelRequestResponse>>> => {
    const res = await httpClient.get<ApiResponse<PageResponse<CancelRequestResponse>>>('/cancellations/all', { params: { page, size } });
    return res.data;
  },

  /** Đếm đơn PENDING – dùng cho sidebar badge */
  getPendingCount: async (): Promise<ApiResponse<number>> => {
    const res = await httpClient.get<ApiResponse<number>>('/cancellations/pending-count');
    return res.data;
  },

  approveCancelRequest: async (id: number): Promise<ApiResponse<CancelRequestResponse>> => {
    const res = await httpClient.patch<ApiResponse<CancelRequestResponse>>(`/cancellations/${id}/approve`);
    return res.data;
  },

  rejectCancelRequest: async (id: number, data: RejectCancelRequest): Promise<ApiResponse<CancelRequestResponse>> => {
    const res = await httpClient.patch<ApiResponse<CancelRequestResponse>>(`/cancellations/${id}/reject`, data);
    return res.data;
  },
};
