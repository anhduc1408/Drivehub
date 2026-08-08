// c:\Code\DoAn\frontend\src\services\swap.service.ts
import httpClient from '@/lib/httpClient';
import { ApiResponse } from '@/types';
import { ScheduleSwapRequest, ScheduleSwapResponse } from '@/types/swap';

export const swapService = {
  createSwapRequest: async (data: ScheduleSwapRequest): Promise<ApiResponse<ScheduleSwapResponse>> => {
    const response = await httpClient.post<ApiResponse<ScheduleSwapResponse>>('/schedule-swaps', data);
    return response.data;
  },

  getPendingSwapRequests: async (): Promise<ApiResponse<ScheduleSwapResponse[]>> => {
    const response = await httpClient.get<ApiResponse<ScheduleSwapResponse[]>>('/schedule-swaps/pending');
    return response.data;
  },

  approveSwapRequest: async (requestId: number): Promise<ApiResponse<void>> => {
    const response = await httpClient.put<ApiResponse<void>>(`/schedule-swaps/${requestId}/approve`);
    return response.data;
  },

  rejectSwapRequest: async (requestId: number, reason: string): Promise<ApiResponse<void>> => {
    const response = await httpClient.put<ApiResponse<void>>(`/schedule-swaps/${requestId}/reject`, { reason });
    return response.data;
  },
};
