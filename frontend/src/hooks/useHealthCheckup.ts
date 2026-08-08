// d:\SE_GRA_ELE\drivehub\frontend\src\hooks\useHealthCheckup.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { healthCheckupService } from '@/services/healthCheckup.service';
import { BulkUpdateStatusRequest, SearchByDateRangeParams } from '@/types/healthCheckup';

export const HEALTH_CHECKUP_KEYS = {
  all: ['health-checkup'] as const,
  byDate: (p: SearchByDateRangeParams) => [...HEALTH_CHECKUP_KEYS.all, 'date', p] as const,
  byKeyword: (k: string) => [...HEALTH_CHECKUP_KEYS.all, 'keyword', k] as const,
};

export function useSearchByDateRange(params: SearchByDateRangeParams, enabled: boolean) {
  return useQuery({
    queryKey: HEALTH_CHECKUP_KEYS.byDate(params),
    queryFn: () => healthCheckupService.searchByDateRange(params),
    enabled,
    staleTime: 30_000,
  });
}

export function useSearchByKeyword(keyword: string, enabled: boolean) {
  return useQuery({
    queryKey: HEALTH_CHECKUP_KEYS.byKeyword(keyword),
    queryFn: () => healthCheckupService.searchByKeyword(keyword),
    enabled,
    staleTime: 30_000,
  });
}

export function useBulkUpdateStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (req: BulkUpdateStatusRequest) =>
      healthCheckupService.bulkUpdateStatus(req),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: HEALTH_CHECKUP_KEYS.all });
    },
  });
}
