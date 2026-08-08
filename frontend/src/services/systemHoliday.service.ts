// frontend/src/services/systemHoliday.service.ts
import httpClient from '@/lib/httpClient';
import type { ApiResponse, SystemHoliday, SystemHolidayRequest, PageResponse } from '@/types';

export interface SystemHolidayQueryParams {
  page?: number;
  size?: number;
}

export const systemHolidayService = {
  /** Tạo mới ngày nghỉ lễ */
  async create(data: SystemHolidayRequest): Promise<SystemHoliday> {
    const res = await httpClient.post<ApiResponse<SystemHoliday>>('/system-holidays', data);
    return res.data.result;
  },

  /** Cập nhật ngày nghỉ lễ */
  async update(id: number | string, data: SystemHolidayRequest): Promise<SystemHoliday> {
    const res = await httpClient.put<ApiResponse<SystemHoliday>>(`/system-holidays/${id}`, data);
    return res.data.result;
  },

  /** Xóa mềm ngày nghỉ lễ */
  async delete(id: number | string): Promise<void> {
    await httpClient.delete<ApiResponse<void>>(`/system-holidays/${id}`);
  },

  /** Lấy chi tiết ngày nghỉ lễ */
  async getById(id: number | string): Promise<SystemHoliday> {
    const res = await httpClient.get<ApiResponse<SystemHoliday>>(`/system-holidays/${id}`);
    return res.data.result;
  },

  /** Lấy danh sách ngày nghỉ lễ có phân trang */
  async getAll(params?: SystemHolidayQueryParams): Promise<PageResponse<SystemHoliday>> {
    const res = await httpClient.get<ApiResponse<PageResponse<SystemHoliday>>>('/system-holidays', { params });
    return res.data.result;
  },
};
