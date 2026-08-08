import httpClient from '@/lib/httpClient';
import { ApiResponse, PageResponse, ComplaintRequestDto, ComplaintResponseDto } from '@/types';

export const complaintService = {
  createComplaint: async (data: ComplaintRequestDto): Promise<ApiResponse<ComplaintResponseDto>> => {
    const response = await httpClient.post<ApiResponse<ComplaintResponseDto>>('/complaints', data);
    return response.data;
  },

  getMyComplaints: async (page: number = 1, size: number = 10): Promise<ApiResponse<PageResponse<ComplaintResponseDto>>> => {
    const response = await httpClient.get<ApiResponse<PageResponse<ComplaintResponseDto>>>('/complaints/my', {
      params: { page, size }
    });
    return response.data;
  },

  getAllComplaints: async (page: number = 1, size: number = 10, status?: string): Promise<ApiResponse<PageResponse<ComplaintResponseDto>>> => {
    const response = await httpClient.get<ApiResponse<PageResponse<ComplaintResponseDto>>>('/complaints', {
      params: { page, size, ...(status && status !== 'ALL' ? { status } : {}) }
    });
    return response.data;
  },

  approveComplaint: async (id: number, data: { notes: string; version: number }): Promise<ApiResponse<ComplaintResponseDto>> => {
    const response = await httpClient.put<ApiResponse<ComplaintResponseDto>>(`/complaints/${id}/approve`, data);
    return response.data;
  },

  rejectComplaint: async (id: number, data: { notes: string; version: number }): Promise<ApiResponse<ComplaintResponseDto>> => {
    const response = await httpClient.put<ApiResponse<ComplaintResponseDto>>(`/complaints/${id}/reject`, data);
    return response.data;
  },
};
