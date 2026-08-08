import httpClient from '@/lib/httpClient';
import type { ApiResponse, PaginatedResponse } from '@/types';
import type { Blog, BlogRequest, BlogQueryParams } from '@/types/blog';

export const blogService = {
  async getBlogs(params?: BlogQueryParams): Promise<PaginatedResponse<Blog>> {
    const res = await httpClient.get<ApiResponse<PaginatedResponse<Blog>>>('/blogs', { params });
    return res.data.result;
  },

  async getBlogById(id: number): Promise<Blog> {
    const res = await httpClient.get<ApiResponse<Blog>>(`/blogs/${id}`);
    return res.data.result;
  },

  async createBlog(data: BlogRequest, imageFile?: File): Promise<Blog> {
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    if (imageFile) {
      formData.append('image', imageFile);
    }
    const res = await httpClient.post<ApiResponse<Blog>>('/blogs', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.result;
  },

  async updateBlog(id: number, data: BlogRequest, imageFile?: File): Promise<Blog> {
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    if (imageFile) {
      formData.append('image', imageFile);
    }
    const res = await httpClient.put<ApiResponse<Blog>>(`/blogs/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.result;
  },

  async deleteBlog(id: number): Promise<void> {
    await httpClient.delete(`/blogs/${id}`);
  },

  async reviewBlog(id: number, status: string): Promise<Blog> {
    const res = await httpClient.put<ApiResponse<Blog>>(`/blogs/${id}/status`, null, {
      params: { status },
    });
    return res.data.result;
  },

  async getPublicBlogs(params?: BlogQueryParams): Promise<PaginatedResponse<Blog>> {
    const res = await httpClient.get<ApiResponse<PaginatedResponse<Blog>>>('/blogs/public', { params });
    return res.data.result;
  },

  async getPublicBlogById(id: number): Promise<Blog> {
    const res = await httpClient.get<ApiResponse<Blog>>(`/blogs/public/${id}`);
    return res.data.result;
  },
};
