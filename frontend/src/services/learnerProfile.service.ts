import httpClient from '@/lib/httpClient';
import type { ApiResponse } from '@/types';
import type {
  LearnerProfileResponse,
  ProfileApproveRequest,
  ProfileRejectRequest,
  VneidExtractionResponse
} from '@/types/learnerProfile';

export const learnerProfileService = {
  async getProfile(id: number): Promise<LearnerProfileResponse> {
    const res = await httpClient.get<ApiResponse<LearnerProfileResponse>>(`/profiles/${id}`);
    return res.data.result;
  },

  async approveProfile(id: number, data: ProfileApproveRequest): Promise<LearnerProfileResponse> {
    const res = await httpClient.post<ApiResponse<LearnerProfileResponse>>(`/profiles/${id}/approve`, data);
    return res.data.result;
  },

  async rejectProfile(id: number, data: ProfileRejectRequest): Promise<LearnerProfileResponse> {
    const res = await httpClient.post<ApiResponse<LearnerProfileResponse>>(`/profiles/${id}/reject`, data);
    return res.data.result;
  },

  async updatePortrait(id: number, portraitImage: string): Promise<void> {
    await httpClient.post<ApiResponse<void>>(`/profiles/${id}/portrait`, { portraitImage });
  },

  async extractVneidInfo(id: number): Promise<VneidExtractionResponse> {
    const res = await httpClient.get<ApiResponse<VneidExtractionResponse>>(`/profiles/${id}/extract-vneid`);
    return res.data.result;
  }
};
