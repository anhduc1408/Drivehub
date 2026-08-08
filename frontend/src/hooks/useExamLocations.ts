// frontend/src/hooks/useExamLocations.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { examLocationService, ExamLocationQueryParams } from '@/services/examLocation.service';
import type { ExamLocationRequest } from '@/types';
import { useToast } from './useToast';

export function useExamLocations(params?: ExamLocationQueryParams) {
  return useQuery({
    queryKey: ['examLocations', params],
    queryFn: () => examLocationService.getAll(params),
  });
}

export function useExamLocation(id: number | string | undefined) {
  return useQuery({
    queryKey: ['examLocation', id],
    queryFn: () => examLocationService.getById(id!),
    enabled: !!id,
  });
}

export function useCreateExamLocation() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (data: ExamLocationRequest) => examLocationService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['examLocations'] });
      success('Thành công', 'Thêm sân thi thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi tạo sân thi.';
      error('Thất bại', message);
    },
  });
}

export function useUpdateExamLocation() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: ({ id, data }: { id: number | string; data: ExamLocationRequest }) =>
      examLocationService.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['examLocations'] });
      queryClient.invalidateQueries({ queryKey: ['examLocation', variables.id] });
      success('Thành công', 'Cập nhật thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi cập nhật.';
      error('Thất bại', message);
    },
  });
}

export function useToggleExamLocationStatus() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (id: number | string) => examLocationService.toggleStatus(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['examLocations'] });
      queryClient.invalidateQueries({ queryKey: ['examLocation', id] });
      success('Thành công', 'Cập nhật trạng thái thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi cập nhật trạng thái.';
      error('Thất bại', message);
    },
  });
}

export function useDeleteExamLocation() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (id: number | string) => examLocationService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['examLocations'] });
      success('Thành công', 'Xóa sân thi thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi xóa sân thi.';
      error('Thất bại', message);
    },
  });
}
