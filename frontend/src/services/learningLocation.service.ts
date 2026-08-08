// c:\Code\DoAn\frontend\src\services\learningLocation.service.ts
import httpClient from '@/lib/httpClient';
import { ApiResponse, PageResponse, LearningLocation, LearningLocationRequest, InstructorAssignmentRequest, InstructorProfileResponse } from '@/types';

export const learningLocationService = {
  getAllLocations: async (
    page: number = 1,
    size: number = 10,
    search?: string
  ): Promise<ApiResponse<PageResponse<LearningLocation>>> => {
    const response = await httpClient.get<ApiResponse<PageResponse<LearningLocation>>>('/learning-locations', {
      params: { page, size, search },
    });
    return response.data;
  },

  getAllActiveLocations: async (): Promise<ApiResponse<LearningLocation[]>> => {
    const response = await httpClient.get<ApiResponse<LearningLocation[]>>('/learning-locations/active');
    return response.data;
  },

  getLocationById: async (id: number): Promise<ApiResponse<LearningLocation>> => {
    const response = await httpClient.get<ApiResponse<LearningLocation>>(`/learning-locations/${id}`);
    return response.data;
  },

  createLocation: async (data: LearningLocationRequest): Promise<ApiResponse<LearningLocation>> => {
    const response = await httpClient.post<ApiResponse<LearningLocation>>('/learning-locations', data);
    return response.data;
  },

  updateLocation: async (id: number, data: LearningLocationRequest): Promise<ApiResponse<LearningLocation>> => {
    const response = await httpClient.put<ApiResponse<LearningLocation>>(`/learning-locations/${id}`, data);
    return response.data;
  },

  deleteLocation: async (id: number): Promise<ApiResponse<void>> => {
    const response = await httpClient.delete<ApiResponse<void>>(`/learning-locations/${id}`);
    return response.data;
  },

  getAssignedInstructors: async (id: number): Promise<ApiResponse<InstructorProfileResponse[]>> => {
    const response = await httpClient.get<ApiResponse<InstructorProfileResponse[]>>(`/learning-locations/${id}/instructors`);
    return response.data;
  },

  getAllAssignments: async (): Promise<ApiResponse<InstructorProfileResponse[]>> => {
    const response = await httpClient.get<ApiResponse<InstructorProfileResponse[]>>('/learning-locations/assignments');
    return response.data;
  },

  assignInstructor: async (id: number, data: InstructorAssignmentRequest): Promise<ApiResponse<void>> => {
    const response = await httpClient.post<ApiResponse<void>>(`/learning-locations/${id}/instructors`, data);
    return response.data;
  },

  unassignInstructor: async (locationId: number, instructorId: number): Promise<ApiResponse<void>> => {
    const response = await httpClient.delete<ApiResponse<void>>(`/learning-locations/${locationId}/instructors/${instructorId}`);
    return response.data;
  },

  resolveMapUrl: async (url: string): Promise<ApiResponse<string>> => {
    const response = await httpClient.get<ApiResponse<string>>('/learning-locations/resolve-map-url', {
      params: { url },
    });
    return response.data;
  },
};
