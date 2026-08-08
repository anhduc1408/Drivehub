import httpClient from '@/lib/httpClient';
import type { ApiResponse } from '@/types';

export interface RevenuePeriod {
  label: string;
  revenue: number;
}

export interface CourseEnrollment {
  courseName: string;
  count: number;
  percentage: number;
}

export interface RecentRegistration extends Record<string, unknown> {
  id: number;
  learner: string;
  phone: string;
  course: string;
  branch: string;
  value: number;
  status: 'PAID' | 'DEPOSIT' | 'UNPAID';
}

export interface DashboardStats {
  totalRevenue: number;
  revenueGrowth: number;
  totalEnrollments: number;
  enrollmentGrowth: number;
  averageTransactionValue: number;
  averageTransactionGrowth: number;
  totalCourses: number;
  revenueByPeriod: RevenuePeriod[];
  enrollmentsByCourse: CourseEnrollment[];
  recentRegistrations: RecentRegistration[];
}

export const dashboardService = {
  /** Fetch aggregated statistical reports for a given period */
  async getStats(startDate: string, endDate: string): Promise<DashboardStats> {
    const res = await httpClient.get<ApiResponse<DashboardStats>>('/dashboard/stats', {
      params: { startDate, endDate }
    });
    return res.data.result;
  },

  /** Export statistical reports as an Excel (.xlsx) blob */
  async exportStats(startDate: string, endDate: string): Promise<Blob> {
    const res = await httpClient.get('/dashboard/export', {
      params: { startDate, endDate },
      responseType: 'blob'
    });
    return res.data;
  }
};
