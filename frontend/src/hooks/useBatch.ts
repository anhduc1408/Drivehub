import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { batchService } from '@/services/batch.service';
import type { PaginationParams } from '@/types';
import type { BatchRequest, BatchReviewRequest, BatchLearnerRequest, BatchLockRequest } from '@/types/batch';

// ============================================================
// BATCH (CLASS) REACT QUERY HOOKS — mirrors useCourse.ts patterns
// ============================================================

export const batchKeys = {
  all: ['batches'] as const,
  lists: () => [...batchKeys.all, 'list'] as const,
  list: (params: PaginationParams & { search?: string; status?: string; courseId?: number; editStatus?: string }) =>
    [...batchKeys.lists(), params] as const,
  details: () => [...batchKeys.all, 'detail'] as const,
  detail: (id: number) => [...batchKeys.details(), id] as const,
  eligibleLearners: (id: number, filters: Record<string, any>) =>
    [...batchKeys.detail(id), 'eligible-learners', filters] as const,
};

// ─── UC-08: List ──────────────────────────────────────────────────
export const useBatches = (params: PaginationParams & { search?: string; status?: string; courseId?: number; editStatus?: string }) => {
  return useQuery({
    queryKey: batchKeys.list(params || {}),
    queryFn: () => batchService.getBatches(params),
  });
};

// ─── UC-08: Detail ────────────────────────────────────────────────
export const useBatch = (id: number) => {
  return useQuery({
    queryKey: batchKeys.detail(id),
    queryFn: () => batchService.getBatchById(id),
    enabled: !!id,
  });
};

// ─── UC-07: Create ────────────────────────────────────────────────
export const useCreateBatch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BatchRequest) => batchService.createBatch(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: batchKeys.lists() });
    },
  });
};

// ─── UC-09: Update metadata ──────────────────────────────────────
export const useUpdateBatch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: BatchRequest }) => batchService.updateBatch(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: batchKeys.lists() });
      queryClient.invalidateQueries({ queryKey: batchKeys.detail(variables.id) });
    },
  });
};

// ─── UC-07 Alt-3: Cancel approval ────────────────────────────────
export const useCancelBatchApproval = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => batchService.cancelApproval(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: batchKeys.lists() });
      queryClient.invalidateQueries({ queryKey: batchKeys.detail(id) });
    },
  });
};

// ─── UC-09 Alt-1: Cancel update request ──────────────────────────
export const useCancelUpdateRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => batchService.cancelUpdateRequest(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: batchKeys.lists() });
      queryClient.invalidateQueries({ queryKey: batchKeys.detail(id) });
    },
  });
};

// ─── UC-08 Alt-2: Delete draft ───────────────────────────────────
export const useDeleteBatchDraft = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => batchService.deleteDraft(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: batchKeys.lists() });
    },
  });
};

// ─── UC-10: Add learners ─────────────────────────────────────────
export function useAddLearners() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: BatchLearnerRequest }) => batchService.addLearners(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: batchKeys.all });
    },
  });
}

// ─── UC-10 Alt-1: Remove learner ────────────────────────────────
export function useRemoveLearner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, learnerCourseId }: { id: number; learnerCourseId: number }) => batchService.removeLearner(id, learnerCourseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: batchKeys.all });
    },
  });
}

// ─── UC-10: Batch learners ───────────────────────────────────────
export function useBatchLearners(batchId: number) {
  return useQuery({
    queryKey: ['batches', batchId, 'learners'],
    queryFn: () => batchService.getBatchLearners(batchId),
  });
}

// ─── UC-10: Eligible learners ────────────────────────────────────
export const useEligibleLearners = (id: number, params?: PaginationParams & { search?: string }) => {
  return useQuery({
    queryKey: batchKeys.eligibleLearners(id, params || {}),
    queryFn: () => batchService.getEligibleLearners(id, params),
    enabled: !!id,
  });
};

// ─── UC-11: Lock ────────────────────────────────────────────────
export const useLockBatch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: BatchLockRequest }) => batchService.lockBatch(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: batchKeys.lists() });
      queryClient.invalidateQueries({ queryKey: batchKeys.detail(variables.id) });
    },
  });
};

// ─── UC-12: Pending approvals ───────────────────────────────────
export const useBatchPendingApprovals = (params?: PaginationParams & { type?: string }) => {
  return useQuery({
    queryKey: [...batchKeys.all, 'pending', params || {}],
    queryFn: () => batchService.getPendingApprovals(params),
  });
};

// ─── UC-12: Review ──────────────────────────────────────────────
export const useReviewBatch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: BatchReviewRequest }) =>
      batchService.reviewBatch(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [...batchKeys.all, 'pending'] });
      queryClient.invalidateQueries({ queryKey: batchKeys.lists() });
      queryClient.invalidateQueries({ queryKey: batchKeys.detail(variables.id) });
    },
  });
};
