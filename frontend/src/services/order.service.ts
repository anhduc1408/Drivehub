import httpClient from '@/lib/httpClient';
import { ApiResponse } from '@/types/index';

export interface CourseEnrollRequest {
  courseId: number;
  email?: string;
  phone?: string;
  fullName?: string;
  otp?: string;
  installmentIds: number[];
  referralEmail?: string;
  paymentMethod: 'PAYOS' | 'CASH';
}

export interface CourseEnrollResponse {
  orderCode: string;
  checkoutUrl: string | null;
  targetPrice: number;
}

export const orderService = {
  sendOtp: async (email: string) => {
    const { data } = await httpClient.post<ApiResponse<string>>('/orders/send-otp', { email });
    return data.result;
  },

  submitOrder: async (request: CourseEnrollRequest) => {
    const { data } = await httpClient.post<ApiResponse<CourseEnrollResponse>>('/orders/submit', request);
    return data.result;
  },
};
