import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelRequestService } from '@/services/cancelRequest.service';
import { RejectCancelRequest } from '@/types/cancelRequest';
import { useToast } from '@/hooks/useToast';

/** Danh sách đơn PENDING (phân trang) */
export const useGetPendingCancelRequests = (page = 0, size = 20) => {
  return useQuery({
    queryKey: ['cancelRequests', 'pending', page, size],
    queryFn: () => cancelRequestService.getPendingRequests(page, size),
  });
};

/** Tất cả đơn (mọi trạng thái) – dùng cho trang quản lý */
export const useGetAllCancelRequests = (page = 0, size = 50) => {
  return useQuery({
    queryKey: ['cancelRequests', 'all', page, size],
    queryFn: () => cancelRequestService.getAllRequests(page, size),
    refetchInterval: 30_000, // soft realtime
  });
};

/** Số đơn PENDING – dùng cho sidebar badge (refetch 30s) */
export const useGetPendingCancelCount = () => {
  return useQuery({
    queryKey: ['cancelRequests', 'pendingCount'],
    queryFn: () => cancelRequestService.getPendingCount(),
    refetchInterval: 30_000,
  });
};

export const useApproveCancelRequest = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: (id: number) => cancelRequestService.approveCancelRequest(id),
    onSuccess: (response) => {
      success(response.message || 'Đã chấp nhận yêu cầu hủy');
      queryClient.invalidateQueries({ queryKey: ['cancelRequests'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi chấp nhận yêu cầu');
    },
  });
};

export const useRejectCancelRequest = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: RejectCancelRequest }) =>
      cancelRequestService.rejectCancelRequest(id, data),
    onSuccess: (response) => {
      success(response.message || 'Đã từ chối yêu cầu hủy');
      queryClient.invalidateQueries({ queryKey: ['cancelRequests'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi từ chối yêu cầu');
    },
  });
};
