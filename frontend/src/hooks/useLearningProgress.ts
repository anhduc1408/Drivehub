import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { learningProgressService } from "../services";
import {
  ProgressSettingRequest,
  LearnerProgressManualRequest,
} from "../types";

export const useLearningProgressSettings = () => {
  return useQuery({
    queryKey: ["learning-progress-settings"],
    queryFn: async () => {
      const response = await learningProgressService.getAllSettings();
      return response.result;
    },
  });
};

export const useActiveLearningProgressSettings = () => {
  return useQuery({
    queryKey: ["learning-progress-settings", "active"],
    queryFn: async () => {
      const response = await learningProgressService.getActiveSettings();
      return response.result;
    },
  });
};

export const useCreateProgressSetting = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ProgressSettingRequest) => learningProgressService.createSetting(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["learning-progress-settings"] });
    },
  });
};

export const useUpdateProgressSetting = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ProgressSettingRequest }) =>
      learningProgressService.updateSetting(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["learning-progress-settings"] });
    },
  });
};

export const useHideProgressSetting = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => learningProgressService.hideSetting(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["learning-progress-settings"] });
    },
  });
};

export const useUpdateManualProgress = () => {
  return useMutation({
    mutationFn: (data: LearnerProgressManualRequest) => learningProgressService.updateManualProgress(data),
  });
};

export const useUpdateBulkProgress = () => {
  return useMutation({
    mutationFn: ({
      progressSettingId,
      courseIds,
      file,
    }: {
      progressSettingId: number;
      courseIds: number[];
      file: File;
    }) => learningProgressService.updateBulkProgress(progressSettingId, courseIds, file),
  });
};

export const useBulkJobStatus = (jobId: string | null) => {
  return useQuery({
    queryKey: ["bulk-job-status", jobId],
    queryFn: async () => {
      if (!jobId) return null;
      const res = await learningProgressService.getBulkJobStatus(jobId);
      return res.result;
    },
    enabled: !!jobId,
    refetchInterval: (query) => {
      const status = query.state?.data?.status;
      if (status === "Completed" || status === "Partial_Success" || status === "Failed") {
        return false; // Stop polling
      }
      return 3000; // Poll every 3 seconds
    },
  });
};
