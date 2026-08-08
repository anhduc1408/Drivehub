import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { theoryService } from '@/services/theory.service';
import type { QuestionType } from '@/types/theory';

export const useQuestionsByType = (type: QuestionType) => {
  return useQuery({
    queryKey: ['theory', 'questions', type],
    queryFn: () => theoryService.getQuestionsByType(type),
    staleTime: 5 * 60 * 1000, // 5 minutes cache
    gcTime: 10 * 60 * 1000,
  });
};

export const useMotorbikeQuestionIds = () => {
  return useQuery({
    queryKey: ['theory', 'motorbike-question-ids'],
    queryFn: () => theoryService.getMotorbikeQuestionIds(),
    staleTime: 24 * 60 * 60 * 1000, // Static, cache for 24 hours
    gcTime: 24 * 60 * 60 * 1000,
  });
};

export const useExamConfig = (category: string) => {
  return useQuery({
    queryKey: ['theory', 'exam-config', category],
    queryFn: () => theoryService.getExamConfig(category),
    enabled: !!category,
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
};

export const useSubmitExamResult = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: theoryService.submitExamResult,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['theory', 'exam-history'] });
    },
  });
};

export const useExamHistory = () => {
  return useQuery({
    queryKey: ['theory', 'exam-history'],
    queryFn: () => theoryService.getExamHistory(),
  });
};

export const useExamResultDetails = (examResultId: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['theory', 'exam-result', examResultId],
    queryFn: () => theoryService.getExamResultDetails(examResultId),
    enabled: enabled && !!examResultId,
  });
};

