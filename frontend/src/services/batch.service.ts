import httpClient from '@/lib/httpClient';
import type { ApiResponse, PaginationParams } from '@/types';
import type { Batch, BatchRequest, BatchReviewRequest, BatchLearnerRequest, BatchLockRequest, PageResponse, EligibleLearner } from '@/types/batch';

// ============================================================
// BATCH (CLASS) SERVICE — mirrors course.service.ts patterns
// ============================================================

export const batchService = {
  // ─── UC-08: Get batches list ───────────────────────────────────────
  async getBatches(params?: PaginationParams & { search?: string; status?: string; courseId?: number; editStatus?: string }): Promise<PageResponse<Batch>> {
    const res = await httpClient.get<ApiResponse<PageResponse<Batch>>>('/batches', { params });
    return res.data.result;
  },

  // ─── UC-08: Detail ────────────────────────────────────────────────
  async getBatchById(id: number): Promise<Batch> {
    const res = await httpClient.get<ApiResponse<Batch>>(`/batches/${id}`);
    return res.data.result;
  },

  // ─── UC-07: Create ────────────────────────────────────────────────
  async createBatch(data: BatchRequest): Promise<Batch> {
    const res = await httpClient.post<ApiResponse<Batch>>('/batches', data);
    return res.data.result;
  },

  // ─── UC-09: Update metadata ───────────────────────────────────────
  async updateBatch(id: number, data: BatchRequest): Promise<Batch> {
    const res = await httpClient.put<ApiResponse<Batch>>(`/batches/${id}`, data);
    return res.data.result;
  },

  // ─── UC-07 Alt-3: Cancel approval ────────────────────────────────
  async cancelApproval(id: number): Promise<void> {
    await httpClient.post(`/batches/${id}/cancel-approval`);
  },

  // ─── UC-09 Alt-1: Cancel update request ──────────────────────────
  async cancelUpdateRequest(id: number): Promise<void> {
    await httpClient.post(`/batches/${id}/cancel-update`);
  },

  // ─── UC-08 Alt-2: Delete draft ───────────────────────────────────
  async deleteDraft(id: number): Promise<void> {
    await httpClient.delete(`/batches/${id}`);
  },

  // ─── UC-10: Add learners ─────────────────────────────────────────
  async addLearners(id: number, data: BatchLearnerRequest): Promise<Batch> {
    const res = await httpClient.post<ApiResponse<Batch>>(`/batches/${id}/learners`, data);
    return res.data.result;
  },

  // ─── UC-10 Alt-1: Remove learner ─────────────────────────────────
  async removeLearner(id: number, learnerCourseId: number): Promise<Batch> {
    const res = await httpClient.delete<ApiResponse<Batch>>(`/batches/${id}/learners/${learnerCourseId}`);
    return res.data.result;
  },

  // ─── UC-10: Export learners ──────────────────────────────────────
  async exportLearners(id: number): Promise<Blob> {
    const res = await httpClient.get(`/batches/${id}/learners/export`, {
      responseType: 'blob',
      headers: {
        'Accept': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }
    });
    return res.data;
  },

  // ─── Lấy danh sách học viên trong lớp ──────────────────────────
  async getBatchLearners(id: number): Promise<EligibleLearner[]> {
    const res = await httpClient.get<ApiResponse<EligibleLearner[]>>(`/batches/${id}/learners`);
    return res.data.result;
  },

  // ─── UC-10: Eligible learners ────────────────────────────────────
  async getEligibleLearners(id: number, params?: PaginationParams & { search?: string }): Promise<PageResponse<EligibleLearner>> {
    const res = await httpClient.get<ApiResponse<PageResponse<EligibleLearner>>>(`/batches/${id}/eligible-learners`, { params });
    return res.data.result;
  },

  // ─── UC-11: Lock ─────────────────────────────────────────────────
  async lockBatch(id: number, data: BatchLockRequest): Promise<Batch> {
    const res = await httpClient.post<ApiResponse<Batch>>(`/batches/${id}/lock`, data);
    return res.data.result;
  },

  // ─── UC-12: Approvals list ───────────────────────────────────────
  async getPendingApprovals(params?: PaginationParams & { type?: string }): Promise<PageResponse<Batch>> {
    const res = await httpClient.get<ApiResponse<PageResponse<Batch>>>('/batches/approvals', { params });
    return res.data.result;
  },

  // ─── UC-12: Review ───────────────────────────────────────────────
  async reviewBatch(id: number, data: BatchReviewRequest): Promise<Batch> {
    const res = await httpClient.post<ApiResponse<Batch>>(`/batches/${id}/review`, data);
    return res.data.result;
  },
};
