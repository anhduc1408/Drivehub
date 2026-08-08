import httpClient from '@/lib/httpClient';
import type { ApiResponse, PageResponse } from '@/types';

// ============================================================
// RULE SERVICE
// ============================================================

export interface Rule {
  systemRuleId: number;
  code: string;
  title: string;
  category: string;
  description: string;
}

export interface RuleRequest {
  code: string;
  title: string;
  category?: string;
  description?: string;
}

export interface RuleQueryParams {
  page?: number;
  size?: number;
}

export const ruleService = {
  /** Lấy toàn bộ luật đang hoạt động (public, dùng cho trang đăng ký) */
  async getPublic(): Promise<Rule[]> {
    const res = await httpClient.get<ApiResponse<PageResponse<Rule>>>('/rules', {
      params: { page: 1, size: 200 },
    });
    return res.data.result.data;
  },

  /** Lấy danh sách luật có phân trang */
  async getAll(params?: RuleQueryParams): Promise<PageResponse<Rule>> {
    const res = await httpClient.get<ApiResponse<PageResponse<Rule>>>('/rules', { params });
    return res.data.result;
  },

  /** Lấy chi tiết một luật */
  async getById(id: number): Promise<Rule> {
    const res = await httpClient.get<ApiResponse<Rule>>(`/rules/${id}`);
    return res.data.result;
  },

  /** Tạo mới luật (Yêu cầu OWNER) */
  async create(data: RuleRequest): Promise<Rule> {
    const res = await httpClient.post<ApiResponse<Rule>>('/rules', data);
    return res.data.result;
  },

  /** Cập nhật luật (Yêu cầu OWNER) */
  async update(id: number, data: RuleRequest): Promise<Rule> {
    const res = await httpClient.put<ApiResponse<Rule>>(`/rules/${id}`, data);
    return res.data.result;
  },

  /** Xóa mềm luật (Yêu cầu OWNER) */
  async delete(id: number): Promise<void> {
    await httpClient.delete<ApiResponse<void>>(`/rules/${id}`);
  },
};
