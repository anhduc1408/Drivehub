// c:/Code/DoAn/frontend/src/services/datCompletion.service.ts
import httpClient from '@/lib/httpClient';
import type {
  ApiResponse,
  LearnerSearchResponse,
  DatCompletionRequestDto,
  DatCompletionResponseDto,
  PageResponse,
  DatCompletionQueryParams
} from '@/types';

export const datCompletionService = {
  /** Tìm kiếm học viên theo ID, email hoặc SĐT */
  async searchLearner(query: string): Promise<LearnerSearchResponse> {
    const res = await httpClient.get<ApiResponse<LearnerSearchResponse>>('/dat-completion-requests/search-learner', {
      params: { query },
    });
    return res.data.result;
  },

  /** Tạo yêu cầu hoàn thành DAT */
  async createRequest(data: DatCompletionRequestDto): Promise<DatCompletionResponseDto> {
    const res = await httpClient.post<ApiResponse<DatCompletionResponseDto>>('/dat-completion-requests', data);
    return res.data.result;
  },

  /** Lấy lịch sử yêu cầu DAT của giảng viên */
  async getInstructorRequests(params?: DatCompletionQueryParams): Promise<PageResponse<DatCompletionResponseDto>> {
    const res = await httpClient.get<ApiResponse<PageResponse<DatCompletionResponseDto>>>('/dat-completion-requests/my', {
      params,
    });
    return res.data.result;
  },

  /** Lấy danh sách tất cả yêu cầu DAT (Manager) */
  async getAllRequests(params?: DatCompletionQueryParams): Promise<PageResponse<DatCompletionResponseDto>> {
    const queryParams = { ...params };
    if (queryParams.status === 'ALL') {
      delete queryParams.status;
    }
    const res = await httpClient.get<ApiResponse<PageResponse<DatCompletionResponseDto>>>('/dat-completion-requests', {
      params: queryParams,
    });
    return res.data.result;
  },

  /** Phê duyệt yêu cầu DAT (Manager) */
  async approveRequest(id: number): Promise<DatCompletionResponseDto> {
    const res = await httpClient.put<ApiResponse<DatCompletionResponseDto>>(`/dat-completion-requests/${id}/approve`);
    return res.data.result;
  },

  /** Từ chối yêu cầu DAT (Manager) */
  async rejectRequest(id: number, rejectReason: string): Promise<DatCompletionResponseDto> {
    const res = await httpClient.put<ApiResponse<DatCompletionResponseDto>>(`/dat-completion-requests/${id}/reject`, {
      rejectReason,
    });
    return res.data.result;
  },
};
