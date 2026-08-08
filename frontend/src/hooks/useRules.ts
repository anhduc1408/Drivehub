// frontend/src/hooks/useRules.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ruleService, type RuleRequest, type RuleQueryParams } from '@/services/rule.service';
import { useToast } from './useToast';

export function useRules(params?: RuleQueryParams) {
  return useQuery({
    queryKey: ['rules', params],
    queryFn: () => ruleService.getAll(params),
  });
}

/** Dùng cho trang đăng ký — không yêu cầu xác thực */
export function usePublicRules() {
  return useQuery({
    queryKey: ['rules-public'],
    queryFn: () => ruleService.getPublic(),
    staleTime: 5 * 60 * 1000, // cache 5 phút, ít thay đổi
  });
}

export function useRule(id: number | undefined) {
  return useQuery({
    queryKey: ['rule', id],
    queryFn: () => ruleService.getById(id!),
    enabled: !!id,
  });
}

export function useCreateRule() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (data: RuleRequest) => ruleService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      success('Thành công', 'Tạo mới luật thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi tạo luật.';
      error('Thất bại', message);
    },
  });
}

export function useUpdateRule() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: RuleRequest }) =>
      ruleService.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      queryClient.invalidateQueries({ queryKey: ['rule', variables.id] });
      success('Thành công', 'Cập nhật luật thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi cập nhật luật.';
      error('Thất bại', message);
    },
  });
}

export function useDeleteRule() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (id: number) => ruleService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      success('Thành công', 'Xóa luật thành công.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi xóa luật.';
      error('Thất bại', message);
    },
  });
}
