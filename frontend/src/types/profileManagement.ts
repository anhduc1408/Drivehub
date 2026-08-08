import { z } from 'zod';

import { ProfileStatus } from './learnerProfile';
import { PaginationParams } from './index';

export interface GetManagerProfilesParams extends PaginationParams {
  search?: string;
  statuses?: ProfileStatus[];
  assigned?: boolean;
}

export interface ManagerProfileResponse {
  learnerProfileId: number;
  learnerName?: string;
  learnerEmail?: string;
  cccdNumber?: string;
  courseName?: string;
  classType?: string;
  submittedAt?: string;
  profileStatus: ProfileStatus;
  saleId?: number;
  saleName?: string;
  idleHours: number;
  version: number;
}

export const assignSaleSchema = z.object({
  saleId: z.number({ required_error: 'Vui lòng chọn Sale' }),
  version: z.number({ required_error: 'Version is required' })
});

export type AssignSaleRequest = z.infer<typeof assignSaleSchema>;

export const cancelApprovalSchema = z.object({
  rejectionReason: z.string().min(1, 'Lý do từ chối không được để trống'),
  version: z.number({ required_error: 'Version is required' })
});

export type CancelApprovalRequest = z.infer<typeof cancelApprovalSchema>;

export interface ProfileListResponse {
  data: ManagerProfileResponse[];
  totalElements: number;
  totalPages: number;
  pageSize: number;
  pageNumber: number;
}

export interface ProfileAuditLogResponse {
  id: number;
  actionType: string;
  timestamp: string;
  ipAddress: string;
  actorId?: number;
  actorName?: string;
}
