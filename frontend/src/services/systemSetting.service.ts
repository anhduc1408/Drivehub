// c:\Code\DoAn\frontend\src\services\systemSetting.service.ts
import httpClient from '@/lib/httpClient';
import type { ApiResponse, SystemSetting, SystemSettingRequest, BulkCancelResponse } from '@/types';

export const systemSettingService = {
  async getAllSettings(): Promise<ApiResponse<SystemSetting[]>> {
    const res = await httpClient.get<ApiResponse<SystemSetting[]>>('/manager/system-settings');
    return res.data;
  },

  async updateSetting(data: SystemSettingRequest): Promise<ApiResponse<SystemSetting>> {
    const res = await httpClient.put<ApiResponse<SystemSetting>>('/manager/system-settings', data);
    return res.data;
  },

  async cancelNextWeekBookings(): Promise<ApiResponse<BulkCancelResponse>> {
    const res = await httpClient.post<ApiResponse<BulkCancelResponse>>('/manager/system-settings/cancel-next-week');
    return res.data;
  },
};
