// d:\SE_GRA_ELE\drivehub\frontend\src\services\healthCheckup.service.ts
import httpClient from '@/lib/httpClient';
import { ApiResponse, PageResponse } from '@/types';
import {
  BulkUpdateStatusRequest,
  HealthCheckupLearnerResponse,
  SearchByDateRangeParams,
} from '@/types/healthCheckup';

export const healthCheckupService = {
  /**
   * UC-59: Search learners by medical exam date range.
   */
  searchByDateRange: async (
    params: SearchByDateRangeParams
  ): Promise<PageResponse<HealthCheckupLearnerResponse>> => {
    const response = await httpClient.get<ApiResponse<PageResponse<HealthCheckupLearnerResponse>>>(
      '/health-checkup/search-by-date',
      {
        params: {
          fromDate: params.fromDate,
          toDate: params.toDate,
          page: params.page ?? 0,
          size: params.size ?? 10,
        },
      }
    );
    return response.data.result;
  },

  /**
   * UC-60: Search learner by exact email or phone number.
   */
  searchByKeyword: async (
    keyword: string
  ): Promise<HealthCheckupLearnerResponse[]> => {
    const response = await httpClient.get<ApiResponse<HealthCheckupLearnerResponse[]>>(
      '/health-checkup/search-by-keyword',
      { params: { keyword: keyword.trim() } }
    );
    return response.data.result ?? [];
  },

  /**
   * UC-61: Bulk update medical status.
   */
  bulkUpdateStatus: async (request: BulkUpdateStatusRequest): Promise<void> => {
    await httpClient.put('/health-checkup/bulk-update-status', request);
  },
};
