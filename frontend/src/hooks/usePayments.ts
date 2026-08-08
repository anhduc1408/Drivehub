// c:/Code/DoAn/frontend/src/hooks/usePayments.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { paymentService, OfflinePaymentQueryParams } from '@/services/payment.service';
import { TransactionQueryParams } from '@/types';
import { useToast } from './useToast';

export function useAllTransactions(params?: TransactionQueryParams) {
  return useQuery({
    queryKey: ['allTransactions', params],
    queryFn: () => paymentService.getAllTransactions(params),
  });
}

export function usePendingOfflinePayments(params?: OfflinePaymentQueryParams) {
  return useQuery({
    queryKey: ['pendingOfflinePayments', params],
    queryFn: () => paymentService.getPendingOfflinePayments(params),
  });
}

export function useApproveOfflinePayment() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (id: number | string) => paymentService.approveOfflinePayment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingOfflinePayments'] });
      success('Thành công', 'Duyệt thanh toán thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi duyệt thanh toán.';
      error('Thất bại', message);
    },
  });
}

export function useRejectOfflinePayment() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: ({ id, reason }: { id: number | string; reason: string }) =>
      paymentService.rejectOfflinePayment(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingOfflinePayments'] });
      success('Thành công', 'Từ chối thanh toán thành công và đã gửi thông báo email.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi từ chối thanh toán.';
      error('Thất bại', message);
    },
  });
}
