// c:\Code\DoAn\frontend\src\hooks\useFeedback.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { feedbackService } from '@/services/feedback.service';
import { FeedbackRequest } from '@/types';
import { useToast } from '@/hooks/useToast';

export const useCreateFeedback = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: (data: FeedbackRequest) => feedbackService.createFeedback(data),
    onSuccess: (response) => {
      success(response.message || 'Gửi đánh giá thành công');
      queryClient.invalidateQueries({ queryKey: ['feedbacks'] });
      queryClient.invalidateQueries({ queryKey: ['bookings', 'learner-history'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi gửi đánh giá');
    },
  });
};

export const useGetFeedbackByBookingId = (bookingId: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['feedbacks', 'booking', bookingId],
    queryFn: () => feedbackService.getFeedbackByBookingId(bookingId).then((res) => res.result),
    enabled: !!bookingId && enabled,
  });
};

export const useGetLearnerBookingHistory = () => {
  return useQuery({
    queryKey: ['bookings', 'learner-history'],
    queryFn: () => feedbackService.getLearnerBookingHistory().then((res) => res.result || []),
  });
};

export const useGetLearnerFeedbacks = () => {
  return useQuery({
    queryKey: ['feedbacks', 'my'],
    queryFn: () => feedbackService.getLearnerFeedbacks().then((res) => res.result || []),
  });
};

export const useGetAllFeedbacksForAdmin = () => {
  return useQuery({
    queryKey: ['feedbacks', 'admin'],
    queryFn: () => feedbackService.getAllFeedbacksForAdmin().then((res) => res.result || []),
  });
};
