import httpClient from '@/lib/httpClient';
import type { ApiResponse, PageResponse } from '@/types';

// ============================================================
// POLICY SERVICE
// ============================================================

export interface Policy {
  id: number;
  title: string;
  content: string;
  effectiveDate: string;
}

export interface PolicyRequest {
  title: string;
  content: string;
  effectiveDate?: string;
}

export interface PolicyQueryParams {
  page?: number;
  size?: number;
}

export const policyService = {
  /** Lấy toàn bộ chính sách (public, dùng cho trang đăng ký) */
  async getPublic(): Promise<Policy[]> {
    const res = await httpClient.get<ApiResponse<PageResponse<Policy>>>('/policies', {
      params: { page: 1, size: 200 },
    });
    return res.data.result.data;
  },

  /** Lấy danh sách chính sách có phân trang */
  async getAll(params?: PolicyQueryParams): Promise<PageResponse<Policy>> {
    const res = await httpClient.get<ApiResponse<PageResponse<Policy>>>('/policies', { params });
    return res.data.result;
  },

  /** Lấy chi tiết một chính sách */
  async getById(id: number): Promise<Policy> {
    const res = await httpClient.get<ApiResponse<Policy>>(`/policies/${id}`);
    return res.data.result;
  },

  /** Tạo mới chính sách (Yêu cầu OWNER) */
  async create(data: PolicyRequest): Promise<Policy> {
    const res = await httpClient.post<ApiResponse<Policy>>('/policies', data);
    return res.data.result;
  },

  /** Cập nhật chính sách (Yêu cầu OWNER) */
  async update(id: number, data: PolicyRequest): Promise<Policy> {
    const res = await httpClient.put<ApiResponse<Policy>>(`/policies/${id}`, data);
    return res.data.result;
  },

  /** Xóa mềm chính sách (Yêu cầu OWNER) */
  async delete(id: number): Promise<void> {
    await httpClient.delete<ApiResponse<void>>(`/policies/${id}`);
  },
};
