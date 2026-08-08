// c:\Code\DoAn\frontend\src\hooks\useSystemSettings.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { systemSettingService } from '@/services/systemSetting.service';
import { useToast } from './useToast';
import type { SystemSettingRequest } from '@/types';

export function useGetSystemSettings() {
  return useQuery({
    queryKey: ['system-settings'],
    queryFn: async () => {
      const response = await systemSettingService.getAllSettings();
      return response.result;
    },
  });
}

export function useUpdateSystemSetting() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (data: SystemSettingRequest) => systemSettingService.updateSetting(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['system-settings'] });
      success('Thành công', 'Cập nhật cấu hình hệ thống thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi cập nhật cấu hình.';
      error('Thất bại', message);
    },
  });
}

export function useCancelNextWeekBookings() {
  const { success, error } = useToast();

  return useMutation({
    mutationFn: () => systemSettingService.cancelNextWeekBookings(),
    onSuccess: (res) => {
      success('Thành công', res.result.message);
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi thực hiện hủy lịch.';
      error('Thất bại', message);
    },
  });
}
