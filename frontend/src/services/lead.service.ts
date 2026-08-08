import httpClient from '@/lib/httpClient';
import axios from 'axios';
import type { ApiResponse, PaginatedResponse } from '@/types';
import type { Lead, LeadQueryParams, LeadStatus } from '@/types/lead';

export const leadService = {
  async getLeads(params?: LeadQueryParams): Promise<PaginatedResponse<Lead>> {
    const res = await httpClient.get<ApiResponse<PaginatedResponse<Lead>>>('/leads', { params });
    return res.data.result;
  },

  async getLeadById(id: number): Promise<Lead> {
    const res = await httpClient.get<ApiResponse<Lead>>(`/leads/${id}`);
    return res.data.result;
  },

  async updateLeadStatus(id: number, status: LeadStatus, note?: string): Promise<Lead> {
    const res = await httpClient.put<ApiResponse<Lead>>(`/leads/${id}/status`, { status, note });
    return res.data.result;
  },

  async createPublicLead(data: {
    name: string;
    phone: string;
    email?: string;
    courseId: number;
    timeToCall?: string;
    note?: string;
  }): Promise<Lead> {
    const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
    const res = await axios.post<ApiResponse<Lead>>(`${baseURL}/api/public/leads`, data);
    return res.data.result;
  },
};
export default leadService;
