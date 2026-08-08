// frontend/src/hooks/useSystemHolidays.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { systemHolidayService, SystemHolidayQueryParams } from '@/services/systemHoliday.service';
import type { SystemHolidayRequest } from '@/types';
import { useToast } from './useToast';

export function useSystemHolidays(params?: SystemHolidayQueryParams) {
  return useQuery({
    queryKey: ['systemHolidays', params],
    queryFn: () => systemHolidayService.getAll(params),
  });
}

export function useSystemHoliday(id: number | string | undefined) {
  return useQuery({
    queryKey: ['systemHoliday', id],
    queryFn: () => systemHolidayService.getById(id!),
    enabled: !!id,
  });
}

export function useCreateSystemHoliday() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (data: SystemHolidayRequest) => systemHolidayService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemHolidays'] });
      success('Thành công', 'Đã cấu hình kỳ nghỉ hệ thống thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi tạo ngày nghỉ lễ.';
      error('Thất bại', message);
    },
  });
}

export function useUpdateSystemHoliday() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: ({ id, data }: { id: number | string; data: SystemHolidayRequest }) =>
      systemHolidayService.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['systemHolidays'] });
      queryClient.invalidateQueries({ queryKey: ['systemHoliday', variables.id] });
      success('Thành công', 'Cập nhật ngày nghỉ lễ thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi cập nhật.';
      error('Thất bại', message);
    },
  });
}

export function useDeleteSystemHoliday() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (id: number | string) => systemHolidayService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemHolidays'] });
      success('Thành công', 'Xóa ngày nghỉ lễ thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi xóa ngày nghỉ lễ.';
      error('Thất bại', message);
    },
  });
}
