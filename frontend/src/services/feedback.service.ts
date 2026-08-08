// c:\Code\DoAn\frontend\src\services\feedback.service.ts
import httpClient from '@/lib/httpClient';
import { ApiResponse } from '@/types';
import { FeedbackRequest, FeedbackResponse, LearnerBookingHistoryResponse } from '@/types';

export const feedbackService = {
  createFeedback: async (data: FeedbackRequest): Promise<ApiResponse<FeedbackResponse>> => {
    const response = await httpClient.post<ApiResponse<FeedbackResponse>>('/feedbacks', data);
    return response.data;
  },

  getFeedbackByBookingId: async (bookingId: number): Promise<ApiResponse<FeedbackResponse>> => {
    const response = await httpClient.get<ApiResponse<FeedbackResponse>>(`/feedbacks/booking/${bookingId}`);
    return response.data;
  },

  getLearnerBookingHistory: async (): Promise<ApiResponse<LearnerBookingHistoryResponse[]>> => {
    const response = await httpClient.get<ApiResponse<LearnerBookingHistoryResponse[]>>('/feedbacks/my-bookings');
    return response.data;
  },

  getLearnerFeedbacks: async (): Promise<ApiResponse<FeedbackResponse[]>> => {
    const response = await httpClient.get<ApiResponse<FeedbackResponse[]>>('/feedbacks/my');
    return response.data;
  },

  getAllFeedbacksForAdmin: async (): Promise<ApiResponse<FeedbackResponse[]>> => {
    const response = await httpClient.get<ApiResponse<FeedbackResponse[]>>('/feedbacks');
    return response.data;
  },
};
