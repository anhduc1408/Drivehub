// c:/Code/DoAn/frontend/src/hooks/useDatCompletion.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { datCompletionService } from '@/services/datCompletion.service';
import type { DatCompletionRequestDto, DatCompletionQueryParams } from '@/types';
import { useToast } from './useToast';

export function useSearchLearner(query: string | null) {
  return useQuery({
    queryKey: ['searchLearner', query],
    queryFn: () => datCompletionService.searchLearner(query!),
    enabled: query !== null && query.trim() !== '',
    retry: false,
  });
}

export function useInstructorDatRequests(params?: DatCompletionQueryParams) {
  return useQuery({
    queryKey: ['instructorDatRequests', params],
    queryFn: () => datCompletionService.getInstructorRequests(params),
  });
}

export function useCreateDatRequest() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (data: DatCompletionRequestDto) => datCompletionService.createRequest(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructorDatRequests'] });
      success('Thành công', 'Đã gửi yêu cầu xác nhận hoàn thành DAT Đường Trường tới Manager.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi gửi yêu cầu.';
      error('Thất bại', message);
    },
  });
}

export function useAllDatRequests(params?: DatCompletionQueryParams) {
  return useQuery({
    queryKey: ['allDatRequests', params],
    queryFn: () => datCompletionService.getAllRequests(params),
  });
}

export function useApproveDatRequest() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (id: number) => datCompletionService.approveRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allDatRequests'] });
      success('Thành công', 'Đã duyệt yêu cầu hoàn thành DAT Đường Trường của học viên.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi duyệt yêu cầu.';
      error('Thất bại', message);
    },
  });
}

export function useRejectDatRequest() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: ({ id, rejectReason }: { id: number; rejectReason: string }) =>
      datCompletionService.rejectRequest(id, rejectReason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allDatRequests'] });
      success('Thành công', 'Đã từ chối yêu cầu hoàn thành DAT Đường Trường của học viên.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi từ chối yêu cầu.';
      error('Thất bại', message);
    },
  });
}
