import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { complaintService } from '@/services/complaint.service';
import { ComplaintRequestDto } from '@/types';
import { useToast } from '@/hooks/useToast';

export const useMyComplaints = (page: number = 1, size: number = 10) => {
  return useQuery({
    queryKey: ['complaints', 'my', page, size],
    queryFn: () => complaintService.getMyComplaints(page, size),
  });
};

export const useSubmitComplaint = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: (data: ComplaintRequestDto) => complaintService.createComplaint(data),
    onSuccess: (response) => {
      success(response.message || 'Gửi đơn khiếu nại thành công!');
      queryClient.invalidateQueries({ queryKey: ['complaints', 'my'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi gửi đơn khiếu nại');
    },
  });
};

export const useAllComplaints = (page: number = 1, size: number = 10, status?: string) => {
  return useQuery({
    queryKey: ['complaints', 'all', page, size, status],
    queryFn: () => complaintService.getAllComplaints(page, size, status),
  });
};

export const useApproveComplaint = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: { notes: string; version: number } }) =>
      complaintService.approveComplaint(id, data),
    onSuccess: (response) => {
      success(response.message || 'Xử lý đơn thành công!');
      queryClient.invalidateQueries({ queryKey: ['complaints', 'all'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi duyệt đơn');
    },
  });
};

export const useRejectComplaint = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: { notes: string; version: number } }) =>
      complaintService.rejectComplaint(id, data),
    onSuccess: (response) => {
      success(response.message || 'Đã từ chối đơn!');
      queryClient.invalidateQueries({ queryKey: ['complaints', 'all'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi từ chối đơn');
    },
  });
};
