// frontend/src/services/vehicleTypeRequest.service.ts
import httpClient from '@/lib/httpClient';
import type { ApiResponse, PageResponse } from '@/types';
import type {
  VehicleTypeRequestResponse,
  VehicleTypeRequestSubmit,
  VehicleTypeRequestStatus,
  SalaryDetailResponse,
} from '@/types/vehicleTypeRequest';

export const vehicleTypeRequestService = {
  /** Giảng viên gửi yêu cầu xác nhận loại xe */
  async submit(data: VehicleTypeRequestSubmit): Promise<VehicleTypeRequestResponse> {
    const res = await httpClient.post<ApiResponse<VehicleTypeRequestResponse>>(
      '/vehicle-type-requests',
      data
    );
    return res.data.result;
  },

  /** Giảng viên xem yêu cầu của mình */
  async getMyRequests(
    page = 0,
    size = 10
  ): Promise<PageResponse<VehicleTypeRequestResponse>> {
    const res = await httpClient.get<ApiResponse<any>>(
      '/vehicle-type-requests/my',
      { params: { page, size } }
    );
    const springPage = res.data.result;
    return {
      data: springPage.content || springPage.data || [],
      totalPages: springPage.totalPages || 0,
      totalElements: springPage.totalElements || 0,
      pageNumber: springPage.number || springPage.pageNumber || 0,
      pageSize: springPage.size || springPage.pageSize || size,
    };
  },

  /** Lấy yêu cầu mới nhất theo bookingId (để hiển thị trạng thái trên modal) */
  async getLatestByBookingId(
    bookingId: number
  ): Promise<VehicleTypeRequestResponse | null> {
    const res = await httpClient.get<ApiResponse<VehicleTypeRequestResponse | null>>(
      `/vehicle-type-requests/by-booking/${bookingId}`
    );
    return res.data.result ?? null;
  },

  async getAll(
    status?: VehicleTypeRequestStatus,
    page = 0,
    size = 10
  ): Promise<PageResponse<VehicleTypeRequestResponse>> {
    const res = await httpClient.get<ApiResponse<any>>(
      '/vehicle-type-requests',
      { params: { status, page, size } }
    );
    const springPage = res.data.result;
    return {
      data: springPage.content || springPage.data || [],
      totalPages: springPage.totalPages || 0,
      totalElements: springPage.totalElements || 0,
      pageNumber: springPage.number || springPage.pageNumber || 0,
      pageSize: springPage.size || springPage.pageSize || size,
    };
  },

  /** Owner: phê duyệt yêu cầu */
  async approve(requestId: number): Promise<VehicleTypeRequestResponse> {
    const res = await httpClient.patch<ApiResponse<VehicleTypeRequestResponse>>(
      `/vehicle-type-requests/${requestId}/approve`
    );
    return res.data.result;
  },

  /** Owner: từ chối yêu cầu */
  async reject(
    requestId: number,
    rejectReason: string
  ): Promise<VehicleTypeRequestResponse> {
    const res = await httpClient.patch<ApiResponse<VehicleTypeRequestResponse>>(
      `/vehicle-type-requests/${requestId}/reject`,
      { rejectReason }
    );
    return res.data.result;
  },
};

// ─── Salary Service ────────────────────────────────────────────────────────────

/** Dùng cho INSTRUCTOR */
export const instructorSalaryService = {
  async getSalaryDetail(month: number, year: number): Promise<SalaryDetailResponse> {
    const res = await httpClient.get<ApiResponse<SalaryDetailResponse>>(
      '/salary/instructor/detail',
      { params: { month, year } }
    );
    return res.data.result;
  },

  async exportSalaryExcel(month: number, year: number): Promise<Blob> {
    const res = await httpClient.get('/salary/instructor/export', {
      params: { month, year },
      responseType: 'blob',
    });
    return res.data as Blob;
  },
};

/** Dùng cho SALE */
export const saleSalaryService = {
  async getSalaryDetail(month: number, year: number): Promise<SalaryDetailResponse> {
    const res = await httpClient.get<ApiResponse<SalaryDetailResponse>>(
      '/salary/sale/detail',
      { params: { month, year } }
    );
    return res.data.result;
  },

  async exportSalaryExcel(month: number, year: number): Promise<Blob> {
    const res = await httpClient.get('/salary/sale/export', {
      params: { month, year },
      responseType: 'blob',
    });
    return res.data as Blob;
  },
};

/** @deprecated dùng instructorSalaryService hoặc saleSalaryService */
export const salaryService = instructorSalaryService;
