// c:\Code\DoAn\frontend\src\hooks\useLatePayments.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { latePaymentService } from '@/services/latePayment.service';
import { LatePaymentRequestDto } from '@/types';
import { useToast } from '@/hooks/useToast';

export const useMyLatePayments = (page: number = 1, size: number = 10) => {
  return useQuery({
    queryKey: ['latePayments', 'my', page, size],
    queryFn: () => latePaymentService.getMyRequests(page, size),
  });
};

export const useSubmitLatePayment = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: (data: LatePaymentRequestDto) => latePaymentService.createRequest(data),
    onSuccess: (response) => {
      success(response.message || 'Gửi yêu cầu gia hạn học phí thành công!');
      queryClient.invalidateQueries({ queryKey: ['latePayments', 'my'] });
      queryClient.invalidateQueries({ queryKey: ['tuition'] }); // Invalidate tuition data as well if needed
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi gửi yêu cầu gia hạn');
    },
  });
};

export const useAllLatePayments = (page: number = 1, size: number = 10) => {
  return useQuery({
    queryKey: ['latePayments', 'all', page, size],
    queryFn: () => latePaymentService.getAllRequests(page, size),
  });
};

export const useApproveLatePayment = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: (id: number) => latePaymentService.approveRequest(id),
    onSuccess: (response) => {
      success(response.message || 'Đã phê duyệt yêu cầu gia hạn học phí thành công!');
      queryClient.invalidateQueries({ queryKey: ['latePayments'] });
      queryClient.invalidateQueries({ queryKey: ['tuition'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi phê duyệt yêu cầu');
    },
  });
};

export const useRejectLatePayment = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: ({ id, rejectReason }: { id: number; rejectReason: string }) =>
      latePaymentService.rejectRequest(id, { rejectReason }),
    onSuccess: (response) => {
      success(response.message || 'Đã từ chối yêu cầu gia hạn học phí!');
      queryClient.invalidateQueries({ queryKey: ['latePayments'] });
      queryClient.invalidateQueries({ queryKey: ['tuition'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi từ chối yêu cầu');
    },
  });
};
