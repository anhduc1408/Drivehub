import httpClient from '@/lib/httpClient';
import type { ApiResponse, PaginatedResponse, PaginationParams } from '@/types';
import type { Course, CourseRequest } from '@/types/course';

export const courseService = {
  async getCourses(params?: PaginationParams & { status?: string, editStatus?: string, search?: string }): Promise<PaginatedResponse<Course>> {
    const res = await httpClient.get<ApiResponse<PaginatedResponse<Course>>>('/courses', { params });
    return res.data.result;
  },

  async getCourseById(id: number): Promise<Course> {
    const res = await httpClient.get<ApiResponse<Course>>(`/courses/${id}`);
    return res.data.result;
  },

  async createCourse(data: CourseRequest, imageFile?: File): Promise<Course> {
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    if (imageFile) {
      formData.append('image', imageFile);
    }
    const res = await httpClient.post<ApiResponse<Course>>('/courses', formData, {
      headers: {
        'X-Idempotency-Key': crypto.randomUUID(),
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.result;
  },

  async updateCourse(id: number, data: CourseRequest, imageFile?: File): Promise<Course> {
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    if (imageFile) {
      formData.append('image', imageFile);
    }
    const res = await httpClient.put<ApiResponse<Course>>(`/courses/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.result;
  },

  async cancelApproval(id: number): Promise<void> {
    await httpClient.post(`/courses/${id}/cancel-approval`);
  },

  async discardDraft(id: number): Promise<void> {
    await httpClient.delete(`/courses/${id}/draft`);
  },

  async deleteCourse(id: number): Promise<void> {
    await httpClient.delete(`/courses/${id}`);
  },

  async requestDeactivate(id: number, reason: string): Promise<void> {
    await httpClient.post(`/courses/${id}/request-deactivate`, { reason });
  },

  async getPendingApprovals(params?: PaginationParams & { type?: string }): Promise<PaginatedResponse<Course>> {
    const res = await httpClient.get<ApiResponse<PaginatedResponse<Course>>>('/courses/approvals', { params });
    return res.data.result;
  },

  async reviewCourse(id: number, data: import('@/types/course').CourseReviewRequest): Promise<Course> {
    const res = await httpClient.post<ApiResponse<Course>>(`/courses/${id}/review`, data);
    return res.data.result;
  },

  async checkEligibility(id: number): Promise<{ status: string, orderCode?: string }> {
    const res = await httpClient.get<ApiResponse<{ status: string, orderCode?: string }>>(`/orders/eligibility/${id}`);
    return res.data.result;
  },
};
