import { useQuery, useMutation } from '@tanstack/react-query';
import { enrollmentService } from '@/services/enrollment.service';
import type { EnrollmentSubmitRequest, EnrollmentResponse, EnrollmentContextResponse } from '@/types/enrollment';

export const useMyEnrollment = () => {
  return useQuery<EnrollmentResponse[]>({
    queryKey: ['myEnrollment'],
    queryFn: () => enrollmentService.getMyEnrollment(),
    staleTime: 0, // Always fetch to get latest status
    retry: false,
  });
};

export const useEnrollmentContext = () => {
  return useQuery<EnrollmentContextResponse>({
    queryKey: ['enrollmentContext'],
    queryFn: () => enrollmentService.getEnrollmentContext(),
    staleTime: 0, // Always fetch to get latest status
  });
};

export const useSubmitEnrollment = () => {
  return useMutation<EnrollmentResponse, Error, EnrollmentSubmitRequest>({
    mutationFn: (data) => enrollmentService.submitEnrollment(data),
  });
};
