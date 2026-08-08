import httpClient from '@/lib/httpClient';
import { 
  AssignSaleRequest, 
  CancelApprovalRequest, 
  ManagerProfileResponse, 
  ProfileListResponse, 
  ProfileStatus,
  ProfileAuditLogResponse
} from '@/types';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { useToastStore } from '@/store';

export const profileManagementKeys = {
  all: ['managerProfiles'] as const,
  lists: () => [...profileManagementKeys.all, 'list'] as const,
  list: (params: any) => [...profileManagementKeys.lists(), params] as const,
  audits: (id: number) => [...profileManagementKeys.all, 'audits', id] as const,
};

export const profileManagementService = {
  getProfiles: async (statuses?: ProfileStatus[], page: number = 0, size: number = 10, assigned?: boolean, keyword?: string, classType?: string) => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('size', size.toString());
    
    if (statuses && statuses.length > 0) {
      statuses.forEach(s => params.append('statuses', s));
    }

    if (assigned !== undefined) {
      params.append('assigned', assigned.toString());
    }

    if (keyword) {
      params.append('keyword', keyword);
    }

    if (classType && classType !== 'ALL') {
      params.append('classType', classType);
    }
    
    const response = await httpClient.get<{ result: ProfileListResponse }>(`/manager/profiles?${params.toString()}`);
    return response.data.result;
  },

  delegateProfile: async (id: number, data: AssignSaleRequest) => {
    const response = await httpClient.post<{ result: ManagerProfileResponse }>(`/manager/profiles/${id}/delegate`, data);
    return response.data.result;
  },

  reassignProfile: async (id: number, data: AssignSaleRequest) => {
    const response = await httpClient.post<{ result: ManagerProfileResponse }>(`/manager/profiles/${id}/reassign`, data);
    return response.data.result;
  },

  cancelApproval: async (id: number, data: CancelApprovalRequest) => {
    const response = await httpClient.post<{ result: ManagerProfileResponse }>(`/manager/profiles/${id}/cancel-approval`, data);
    return response.data.result;
  },

  getProfileAudits: async (id: number) => {
    const response = await httpClient.get<{ result: ProfileAuditLogResponse[] }>(`/manager/profiles/${id}/audits`);
    return response.data.result;
  }
};

export const useManagerProfiles = (statuses?: ProfileStatus[], page: number = 0, size: number = 10, assigned?: boolean, keyword?: string, classType?: string) => {
  return useQuery({
    queryKey: [...profileManagementKeys.list({ statuses, assigned, classType }), page, size, keyword],
    queryFn: () => profileManagementService.getProfiles(statuses, page, size, assigned, keyword, classType),
    placeholderData: keepPreviousData
  });
};

export const useAssignedProfiles = (statuses?: ProfileStatus[], page: number = 0, size: number = 10) => {
  return useQuery({
    queryKey: ['assignedProfiles', { statuses, page, size }],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('size', size.toString());
      
      if (statuses && statuses.length > 0) {
        statuses.forEach(s => params.append('statuses', s));
      }
      
      const response = await httpClient.get<{ result: ProfileListResponse }>(`/profiles/assigned-to-me?${params.toString()}`);
      return response.data.result;
    },
    placeholderData: keepPreviousData
  });
};

export const useDelegateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: AssignSaleRequest }) => 
      profileManagementService.delegateProfile(id, data),
    onSuccess: () => {
      useToastStore.getState().success('Gán hồ sơ thành công');
      queryClient.invalidateQueries({ queryKey: profileManagementKeys.lists() });
    },
    onError: (error: any) => {
      useToastStore.getState().error('Lỗi', error.response?.data?.message || 'Gán hồ sơ thất bại');
    }
  });
};

export const useReassignProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: AssignSaleRequest }) => 
      profileManagementService.reassignProfile(id, data),
    onSuccess: () => {
      useToastStore.getState().success('Thành công', 'Thu hồi và gán lại thành công');
      queryClient.invalidateQueries({ queryKey: profileManagementKeys.lists() });
    },
    onError: (error: any) => {
      useToastStore.getState().error('Lỗi', error.response?.data?.message || 'Thu hồi thất bại');
    }
  });
};

export const useCancelApproval = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: CancelApprovalRequest }) => 
      profileManagementService.cancelApproval(id, data),
    onSuccess: () => {
      useToastStore.getState().success('Thành công', 'Hủy phê duyệt thành công, đã ghi nhận Strike.');
      queryClient.invalidateQueries({ queryKey: profileManagementKeys.lists() });
    },
    onError: (error: any) => {
      useToastStore.getState().error('Lỗi', error.response?.data?.message || 'Hủy phê duyệt thất bại');
    }
  });
};

export const useProfileAudits = (id: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: profileManagementKeys.audits(id),
    queryFn: () => profileManagementService.getProfileAudits(id),
    enabled: !!id && enabled,
  });
};
