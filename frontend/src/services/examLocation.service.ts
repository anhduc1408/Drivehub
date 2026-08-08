// frontend/src/services/examLocation.service.ts
import httpClient from '@/lib/httpClient';
import type { ApiResponse, ExamLocation, ExamLocationRequest, PageResponse } from '@/types';

export interface ExamLocationQueryParams {
  search?: string;
  status?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  direction?: 'asc' | 'desc';
}

export const examLocationService = {
  /** Tạo mới địa điểm thi */
  async create(data: ExamLocationRequest): Promise<ExamLocation> {
    const res = await httpClient.post<ApiResponse<ExamLocation>>('/exam-locations', data);
    return res.data.result;
  },

  /** Cập nhật địa điểm thi */
  async update(id: number | string, data: ExamLocationRequest): Promise<ExamLocation> {
    const res = await httpClient.put<ApiResponse<ExamLocation>>(`/exam-locations/${id}`, data);
    return res.data.result;
  },

  /** Bật/Tắt hoạt động địa điểm thi */
  async toggleStatus(id: number | string): Promise<ExamLocation> {
    const res = await httpClient.put<ApiResponse<ExamLocation>>(`/exam-locations/${id}/toggle-status`);
    return res.data.result;
  },

  /** Xóa mềm địa điểm thi */
  async delete(id: number | string): Promise<void> {
    await httpClient.delete<ApiResponse<void>>(`/exam-locations/${id}`);
  },

  /** Lấy chi tiết địa điểm thi */
  async getById(id: number | string): Promise<ExamLocation> {
    const res = await httpClient.get<ApiResponse<ExamLocation>>(`/exam-locations/${id}`);
    return res.data.result;
  },

  /** Lấy danh sách địa điểm thi có tìm kiếm, bộ lọc và phân trang */
  async getAll(params?: ExamLocationQueryParams): Promise<PageResponse<ExamLocation>> {
    const res = await httpClient.get<ApiResponse<PageResponse<ExamLocation>>>('/exam-locations', { params });
    return res.data.result;
  },
};
