// c:\Code\DoAn\frontend\src\hooks\useLearningLocations.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { learningLocationService } from '@/services/learningLocation.service';
import { useToast } from '@/hooks/useToast';
import { LearningLocationRequest, InstructorAssignmentRequest } from '@/types';

export const useGetLearningLocations = (page: number, size: number, search?: string) => {
  return useQuery({
    queryKey: ['learningLocations', 'list', page, size, search],
    queryFn: () => learningLocationService.getAllLocations(page, size, search),
  });
};

export const useGetActiveLearningLocations = () => {
  return useQuery({
    queryKey: ['learningLocations', 'active'],
    queryFn: () => learningLocationService.getAllActiveLocations(),
  });
};

export const useGetLearningLocationDetails = (id: number) => {
  return useQuery({
    queryKey: ['learningLocations', 'detail', id],
    queryFn: () => learningLocationService.getLocationById(id),
    enabled: !!id,
  });
};

export const useCreateLearningLocation = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: (data: LearningLocationRequest) => learningLocationService.createLocation(data),
    onSuccess: (response) => {
      success(response.message || 'Tạo địa điểm học thành công');
      queryClient.invalidateQueries({ queryKey: ['learningLocations'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi tạo địa điểm học');
    },
  });
};

export const useUpdateLearningLocation = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: LearningLocationRequest }) =>
      learningLocationService.updateLocation(id, data),
    onSuccess: (response) => {
      success(response.message || 'Cập nhật địa điểm học thành công');
      queryClient.invalidateQueries({ queryKey: ['learningLocations'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi cập nhật địa điểm học');
    },
  });
};

export const useDeleteLearningLocation = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: (id: number) => learningLocationService.deleteLocation(id),
    onSuccess: (response) => {
      success(response.message || 'Xóa địa điểm học thành công');
      queryClient.invalidateQueries({ queryKey: ['learningLocations'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi xóa địa điểm học');
    },
  });
};

export const useGetAssignedInstructors = (locationId: number) => {
  return useQuery({
    queryKey: ['learningLocations', 'instructors', locationId],
    queryFn: () => learningLocationService.getAssignedInstructors(locationId),
    enabled: !!locationId,
  });
};

export const useGetAllAssignments = () => {
  return useQuery({
    queryKey: ['learningLocations', 'allAssignments'],
    queryFn: () => learningLocationService.getAllAssignments(),
  });
};

export const useAssignInstructor = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: ({ locationId, data }: { locationId: number; data: InstructorAssignmentRequest }) =>
      learningLocationService.assignInstructor(locationId, data),
    onSuccess: (response) => {
      success(response.message || 'Gán giảng viên thành công');
      queryClient.invalidateQueries({ queryKey: ['learningLocations'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi gán giảng viên');
    },
  });
};

export const useUnassignInstructor = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: ({ locationId, instructorId }: { locationId: number; instructorId: number }) =>
      learningLocationService.unassignInstructor(locationId, instructorId),
    onSuccess: (response) => {
      success(response.message || 'Gỡ giảng viên thành công');
      queryClient.invalidateQueries({ queryKey: ['learningLocations'] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || 'Có lỗi xảy ra khi gỡ giảng viên');
    },
  });
};
