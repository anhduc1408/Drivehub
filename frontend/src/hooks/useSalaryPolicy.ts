// frontend/src/hooks/useSalaryPolicy.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  salaryPolicyService,
  SalaryPolicyQueryParams,
  SalaryPolicyRequest,
} from '@/services/salaryPolicy.service';
import { useToast } from './useToast';

const QUERY_KEY = 'salaryPolicies';

export function useSalaryPolicies(params?: SalaryPolicyQueryParams) {
  return useQuery({
    queryKey: [QUERY_KEY, params],
    queryFn: () => salaryPolicyService.getAll(params),
  });
}

export function useLatestSalaryPolicy(courseId: number | null) {
  return useQuery({
    queryKey: ['salaryPolicyLatest', courseId],
    queryFn: () => salaryPolicyService.getLatestByCourse(courseId!),
    enabled: !!courseId,
  });
}

export function useConfigureSalaryPolicy() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (data: SalaryPolicyRequest) => salaryPolicyService.configure(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ['salaryPolicyLatest'] });
      success('Thành công', 'Cấu hình chính sách lương thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi lưu cấu hình lương.';
      error('Thất bại', message);
    },
  });
}

export function useDeleteSalaryPolicy() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (id: number) => salaryPolicyService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      success('Thành công', 'Đã xóa cấu hình lương.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi xóa cấu hình lương.';
      error('Thất bại', message);
    },
  });
}
