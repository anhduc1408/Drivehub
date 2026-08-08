// c:\Code\DoAn\frontend\src\hooks\useSwap.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { swapService } from '@/services/swap.service';
import { userService } from '@/services/user.service';
import { learningLocationService } from '@/services/learningLocation.service';
import { ScheduleSwapRequest } from '@/types/swap';
import { useToast } from '@/hooks/useToast';

export const useCreateSwapRequest = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: (data: ScheduleSwapRequest) => swapService.createSwapRequest(data),
    onSuccess: (response) => {
      success(response.message || 'Gửi yêu cầu đổi lịch thành công');
      queryClient.invalidateQueries({ queryKey: ['swaps', 'pending'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi gửi yêu cầu đổi lịch');
    },
  });
};

export const useGetPendingSwapRequests = () => {
  return useQuery({
    queryKey: ['swaps', 'pending'],
    queryFn: () =>
      swapService
        .getPendingSwapRequests()
        .then((res) => {
          console.log('[DEBUG] useGetPendingSwapRequests success:', res);
          return res.result || [];
        })
        .catch((err) => {
          console.error('[DEBUG] useGetPendingSwapRequests error:', err);
          throw err;
        }),
  });
};

export const useGetInstructors = () => {
  return useQuery({
    queryKey: ['users', 'instructors'],
    queryFn: () => userService.getInstructors(),
  });
};

export const useApproveSwapRequest = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: (requestId: number) => swapService.approveSwapRequest(requestId),
    onSuccess: (response) => {
      success(response.message || 'Đồng ý đổi lịch thành công');
      queryClient.invalidateQueries({ queryKey: ['swaps', 'pending'] });
      queryClient.invalidateQueries({ queryKey: ['bookings', 'instructor', 'slots'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi đồng ý đổi lịch');
    },
  });
};

export const useRejectSwapRequest = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: ({ requestId, reason }: { requestId: number; reason: string }) =>
      swapService.rejectSwapRequest(requestId, reason),
    onSuccess: (response) => {
      success(response.message || 'Từ chối đổi lịch thành công');
      queryClient.invalidateQueries({ queryKey: ['swaps', 'pending'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi từ chối đổi lịch');
    },
  });
};

export const useGetInstructorsWithAssignments = () => {
  return useQuery({
    queryKey: ['learningLocations', 'all-instructor-assignments'],
    queryFn: async () => {
      const locationsRes = await learningLocationService.getAllActiveLocations();
      const locations = locationsRes.result || [];

      const assignmentsPromises = locations.map(async (loc) => {
        try {
          const res = await learningLocationService.getAssignedInstructors(loc.learningLocationId);
          return {
            locationId: loc.learningLocationId,
            instructors: res.result || [],
          };
        } catch (e) {
          console.error(`Failed to fetch instructors for location ${loc.learningLocationId}`, e);
          return {
            locationId: loc.learningLocationId,
            instructors: [],
          };
        }
      });

      const results = await Promise.all(assignmentsPromises);

      const assignmentsMap: Record<number, { locationId: number; courseId?: number }> = {};
      results.forEach((item) => {
        item.instructors.forEach((inst) => {
          if (inst.instructorId) {
            assignmentsMap[inst.instructorId] = {
              locationId: item.locationId,
              courseId: inst.courseId,
            };
          }
        });
      });

      return assignmentsMap;
    },
  });
};


