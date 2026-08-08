// c:\Code\DoAn\frontend\src\services\latePayment.service.ts
import httpClient from '@/lib/httpClient';
import { ApiResponse, PageResponse, LatePaymentRequestDto, LatePaymentResponseDto } from '@/types';

export const latePaymentService = {
  createRequest: async (data: LatePaymentRequestDto): Promise<ApiResponse<LatePaymentResponseDto>> => {
    const response = await httpClient.post<ApiResponse<LatePaymentResponseDto>>('/late-payment-requests', data);
    return response.data;
  },

  getMyRequests: async (page: number = 1, size: number = 10): Promise<ApiResponse<PageResponse<LatePaymentResponseDto>>> => {
    const response = await httpClient.get<ApiResponse<PageResponse<LatePaymentResponseDto>>>('/late-payment-requests/my', {
      params: { page, size }
    });
    return response.data;
  },

  getAllRequests: async (page: number = 1, size: number = 10): Promise<ApiResponse<PageResponse<LatePaymentResponseDto>>> => {
    const response = await httpClient.get<ApiResponse<PageResponse<LatePaymentResponseDto>>>('/late-payment-requests', {
      params: { page, size }
    });
    return response.data;
  },

  approveRequest: async (id: number): Promise<ApiResponse<LatePaymentResponseDto>> => {
    const response = await httpClient.put<ApiResponse<LatePaymentResponseDto>>(`/late-payment-requests/${id}/approve`);
    return response.data;
  },

  rejectRequest: async (id: number, data: { rejectReason: string }): Promise<ApiResponse<LatePaymentResponseDto>> => {
    const response = await httpClient.put<ApiResponse<LatePaymentResponseDto>>(`/late-payment-requests/${id}/reject`, data);
    return response.data;
  }
};
