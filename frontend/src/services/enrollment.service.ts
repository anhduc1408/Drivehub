import httpClient from '@/lib/httpClient';
import { ApiResponse } from '@/types';
import { EnrollmentSubmitRequest, EnrollmentResponse, EnrollmentContextResponse } from '../types/enrollment';

export const enrollmentService = {
  getMyEnrollment: async (): Promise<EnrollmentResponse[]> => {
    const response = await httpClient.get<ApiResponse<EnrollmentResponse[]>>('/enrollments/my');
    return response.data.result ?? [];
  },

  getEnrollmentContext: async (): Promise<EnrollmentContextResponse> => {
    const response = await httpClient.get<ApiResponse<EnrollmentContextResponse>>('/enrollments/context');
    return response.data.result!;
  },

  submitEnrollment: async (data: EnrollmentSubmitRequest): Promise<EnrollmentResponse> => {
    const response = await httpClient.post<ApiResponse<EnrollmentResponse>>('/enrollments/submit', data);
    return response.data.result;
  },

  updateMedicalExamDate: async (id: number, medicalExamDate: string): Promise<EnrollmentResponse> => {
    const response = await httpClient.patch<ApiResponse<EnrollmentResponse>>(`/enrollments/${id}/medical`, {
      medicalExamDate
    });
    return response.data.result;
  }
};
