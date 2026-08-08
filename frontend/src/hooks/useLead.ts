import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { leadService } from '@/services/lead.service';
import { publicCourseService } from '@/services/public-course.service';
import type { LeadQueryParams, LeadStatus } from '@/types/lead';

export const leadKeys = {
  all: ['leads'] as const,
  lists: () => [...leadKeys.all, 'list'] as const,
  list: (filters: Record<string, any>) => [...leadKeys.lists(), filters] as const,
  details: () => [...leadKeys.all, 'detail'] as const,
  detail: (id: number) => [...leadKeys.details(), id] as const,
  activeCourses: () => ['activeCourses'] as const,
};

export const useLeads = (params?: LeadQueryParams) => {
  return useQuery({
    queryKey: leadKeys.list(params || {}),
    queryFn: () => leadService.getLeads(params),
  });
};

export const useLead = (id: number) => {
  return useQuery({
    queryKey: leadKeys.detail(id),
    queryFn: () => leadService.getLeadById(id),
    enabled: !!id,
  });
};

export const useUpdateLeadStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status, note }: { id: number; status: LeadStatus; note?: string }) =>
      leadService.updateLeadStatus(id, status, note),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: leadKeys.lists() });
      queryClient.invalidateQueries({ queryKey: leadKeys.detail(variables.id) });
    },
  });
};

export const useCreatePublicLead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      name: string;
      phone: string;
      email?: string;
      courseId: number;
      timeToCall?: string;
      note?: string;
    }) => leadService.createPublicLead(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leadKeys.lists() });
    },
  });
};

export const useActiveCourses = () => {
  return useQuery({
    queryKey: leadKeys.activeCourses(),
    queryFn: async () => {
      const page = await publicCourseService.getCatalog({ page: 1, size: 100 });
      return page.data.map(c => ({
        courseId: c.courseId,
        name: c.name
      }));
    },
  });
};
