import httpClient from '@/lib/httpClient';
import { TuitionResponse } from '@/types/tuition';
import { ApiResponse } from '@/types'; // Assuming there is an ApiResponse type, or we can just expect the data structure

export const tuitionService = {
  getMyTuition: async (): Promise<TuitionResponse> => {
    const response = await httpClient.get('/tuitions/me');
    return response.data.result;
  },
  submitOfflinePayment: async (planId: number, evident: string): Promise<void> => {
    const response = await httpClient.post(`/tuitions/${planId}/offline-payment`, { evident });
    return response.data.result;
  }
};
