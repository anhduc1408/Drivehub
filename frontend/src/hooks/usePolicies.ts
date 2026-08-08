// frontend/src/hooks/usePolicies.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { policyService, type PolicyRequest, type PolicyQueryParams } from '@/services/policy.service';
import { useToast } from './useToast';

export function usePolicies(params?: PolicyQueryParams) {
  return useQuery({
    queryKey: ['policies', params],
    queryFn: () => policyService.getAll(params),
  });
}

/** Dùng cho trang đăng ký — không yêu cầu xác thực */
export function usePublicPolicies() {
  return useQuery({
    queryKey: ['policies-public'],
    queryFn: () => policyService.getPublic(),
    staleTime: 5 * 60 * 1000, // cache 5 phút, ít thay đổi
  });
}

export function usePolicy(id: number | undefined) {
  return useQuery({
    queryKey: ['policy', id],
    queryFn: () => policyService.getById(id!),
    enabled: !!id,
  });
}

export function useCreatePolicy() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (data: PolicyRequest) => policyService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['policies'] });
      success('Thành công', 'Tạo mới chính sách thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi tạo chính sách.';
      error('Thất bại', message);
    },
  });
}

export function useUpdatePolicy() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PolicyRequest }) =>
      policyService.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['policies'] });
      queryClient.invalidateQueries({ queryKey: ['policy', variables.id] });
      success('Thành công', 'Cập nhật chính sách thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi cập nhật chính sách.';
      error('Thất bại', message);
    },
  });
}

export function useDeletePolicy() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (id: number) => policyService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['policies'] });
      success('Thành công', 'Xóa chính sách thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi xóa chính sách.';
      error('Thất bại', message);
    },
  });
}
