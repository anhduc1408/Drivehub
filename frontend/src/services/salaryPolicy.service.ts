// frontend/src/services/salaryPolicy.service.ts
import httpClient from '@/lib/httpClient';
import type { ApiResponse, PageResponse } from '@/types';

export interface SalaryPolicyRequest {
  courseId: number;
  baseSlotRate: number;            // Lương/giờ – xe Trung tâm
  privateVehicleSlotRate: number;  // Lương/giờ – xe Cá nhân
  datCompletionBonus: number;      // Thưởng DAT khi học viên dùng xe Trung tâm
  privateVehicleDatBonus: number;  // Thưởng DAT khi học viên dùng xe Cá nhân
  commissionAmount: number;
  effectiveFrom: string; // ISO date 'YYYY-MM-DD'
}

export interface SalaryPolicyResponse {
  id: number | null;
  courseId: number;
  courseName: string;
  baseSlotRate: number;            // Lương/giờ – xe Trung tâm
  privateVehicleSlotRate: number;  // Lương/giờ – xe Cá nhân
  datCompletionBonus: number;      // Thưởng DAT khi học viên dùng xe Trung tâm
  privateVehicleDatBonus: number;  // Thưởng DAT khi học viên dùng xe Cá nhân
  commissionAmount: number;
  effectiveFrom: string | null;
  createdAt: string | null;
  createdBy: string | null;
  updatedAt: string | null;
}

export interface SalaryPolicyQueryParams {
  courseId?: number;
  page?: number;
  size?: number;
}

export const salaryPolicyService = {
  /** Cấu hình chính sách lương (tạo mới) */
  async configure(data: SalaryPolicyRequest): Promise<SalaryPolicyResponse> {
    const res = await httpClient.post<ApiResponse<SalaryPolicyResponse>>('/salary-policies', data);
    return res.data.result;
  },

  /** Lấy danh sách cấu hình lương */
  async getAll(params?: SalaryPolicyQueryParams): Promise<PageResponse<SalaryPolicyResponse>> {
    const res = await httpClient.get<ApiResponse<PageResponse<SalaryPolicyResponse>>>('/salary-policies', { params });
    return res.data.result;
  },

  /** Lấy cấu hình lương mới nhất của khóa học */
  async getLatestByCourse(courseId: number): Promise<SalaryPolicyResponse> {
    const res = await httpClient.get<ApiResponse<SalaryPolicyResponse>>(`/salary-policies/course/${courseId}/latest`);
    return res.data.result;
  },

  /** Xóa cấu hình lương */
  async delete(id: number): Promise<void> {
    await httpClient.delete<ApiResponse<void>>(`/salary-policies/${id}`);
  },
};
