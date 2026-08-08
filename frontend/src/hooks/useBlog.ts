import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { blogService } from '@/services/blog.service';
import type { BlogRequest, BlogQueryParams } from '@/types/blog';

export const blogKeys = {
  all: ['blogs'] as const,
  lists: () => [...blogKeys.all, 'list'] as const,
  list: (filters: Record<string, any>) => [...blogKeys.lists(), filters] as const,
  details: () => [...blogKeys.all, 'detail'] as const,
  detail: (id: number) => [...blogKeys.details(), id] as const,
  publicLists: () => [...blogKeys.all, 'publicList'] as const,
  publicList: (filters: Record<string, any>) => [...blogKeys.publicLists(), filters] as const,
};

export const useBlogs = (params?: BlogQueryParams) => {
  return useQuery({
    queryKey: blogKeys.list(params || {}),
    queryFn: () => blogService.getBlogs(params),
  });
};

export const useBlog = (id: number) => {
  return useQuery({
    queryKey: blogKeys.detail(id),
    queryFn: () => blogService.getBlogById(id),
    enabled: !!id,
  });
};

export const useCreateBlog = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ data, imageFile }: { data: BlogRequest; imageFile?: File }) =>
      blogService.createBlog(data, imageFile),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: blogKeys.lists() });
      queryClient.invalidateQueries({ queryKey: blogKeys.publicLists() });
    },
  });
};

export const useUpdateBlog = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data, imageFile }: { id: number; data: BlogRequest; imageFile?: File }) =>
      blogService.updateBlog(id, data, imageFile),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: blogKeys.lists() });
      queryClient.invalidateQueries({ queryKey: blogKeys.publicLists() });
      queryClient.invalidateQueries({ queryKey: blogKeys.detail(variables.id) });
    },
  });
};

export const useDeleteBlog = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => blogService.deleteBlog(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: blogKeys.lists() });
      queryClient.invalidateQueries({ queryKey: blogKeys.publicLists() });
      queryClient.invalidateQueries({ queryKey: blogKeys.detail(id) });
    },
  });
};

export const useReviewBlog = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      blogService.reviewBlog(id, status),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: blogKeys.lists() });
      queryClient.invalidateQueries({ queryKey: blogKeys.publicLists() });
      queryClient.invalidateQueries({ queryKey: blogKeys.detail(variables.id) });
    },
  });
};

export const usePublicBlogs = (params?: BlogQueryParams) => {
  return useQuery({
    queryKey: blogKeys.publicList(params || {}),
    queryFn: () => blogService.getPublicBlogs(params),
  });
};

export const usePublicBlog = (id: number) => {
  return useQuery({
    queryKey: ['blogs', 'publicDetail', id],
    queryFn: () => blogService.getPublicBlogById(id),
    enabled: !!id,
  });
};
