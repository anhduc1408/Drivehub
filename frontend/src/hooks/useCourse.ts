import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { courseService } from '@/services/course.service';
import type { PaginationParams } from '@/types';
import type { CourseRequest } from '@/types/course';

export const courseKeys = {
  all: ['courses'] as const,
  lists: () => [...courseKeys.all, 'list'] as const,
  list: (filters: Record<string, any>) => [...courseKeys.lists(), filters] as const,
  details: () => [...courseKeys.all, 'detail'] as const,
  detail: (id: number) => [...courseKeys.details(), id] as const,
  eligibility: (id: number) => [...courseKeys.details(), id, 'eligibility'] as const,
};

export const useCourses = (params?: PaginationParams & { status?: string, editStatus?: string, search?: string, category?: string }) => {
  return useQuery({
    queryKey: courseKeys.list(params || {}),
    queryFn: () => courseService.getCourses(params),
  });
};

export const useCourse = (id: number) => {
  return useQuery({
    queryKey: courseKeys.detail(id),
    queryFn: () => courseService.getCourseById(id),
    enabled: !!id,
  });
};

export const useCourseEligibility = (id: number, enabled: boolean) => {
  return useQuery({
    queryKey: courseKeys.eligibility(id),
    queryFn: () => courseService.checkEligibility(id),
    enabled: !!id && enabled,
  });
};

export const useCreateCourse = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ data, imageFile }: { data: CourseRequest, imageFile?: File }) => courseService.createCourse(data, imageFile),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: courseKeys.lists() });
    },
  });
};

export const useUpdateCourse = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data, imageFile }: { id: number; data: CourseRequest, imageFile?: File }) => courseService.updateCourse(id, data, imageFile),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(variables.id) });
    },
  });
};

export const useCancelCourseApproval = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: number) => courseService.cancelApproval(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(id) });
    },
  });
};

export const useDiscardDraft = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: number) => courseService.discardDraft(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(id) });
    },
  });
};

export const useDeleteCourse = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: number) => courseService.deleteCourse(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: courseKeys.lists() });
    },
  });
};

export const useRequestDeactivate = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => courseService.requestDeactivate(id, reason),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(id) });
    },
  });
};

export const usePendingApprovals = (params?: PaginationParams & { type?: string }) => {
  return useQuery({
    queryKey: [...courseKeys.all, 'pending', params || {}],
    queryFn: () => courseService.getPendingApprovals(params),
  });
};

export const useReviewCourse = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: import('@/types/course').CourseReviewRequest }) => 
      courseService.reviewCourse(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: [...courseKeys.all, 'pending'] });
      queryClient.invalidateQueries({ queryKey: courseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(variables.id) });
    },
  });
};
