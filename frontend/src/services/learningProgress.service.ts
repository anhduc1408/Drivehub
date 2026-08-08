import httpClient from "@/lib/httpClient";
import {
  ProgressSettingRequest,
  ProgressSettingResponse,
  LearnerProgressManualRequest,
  LearnerProgressResultResponse,
  ApiResponse,
  BulkJobResponse,
} from "../types";

export const learningProgressService = {
  // Settings
  getAllSettings: async (): Promise<ApiResponse<ProgressSettingResponse[]>> => {
    const response = await httpClient.get("/manager/learning-progress-settings");
    return response.data;
  },

  getActiveSettings: async (): Promise<ApiResponse<ProgressSettingResponse[]>> => {
    const response = await httpClient.get("/manager/learning-progress-settings/active");
    return response.data;
  },

  createSetting: async (data: ProgressSettingRequest): Promise<ApiResponse<ProgressSettingResponse>> => {
    const response = await httpClient.post("/manager/learning-progress-settings", data);
    return response.data;
  },

  updateSetting: async (id: number, data: ProgressSettingRequest): Promise<ApiResponse<ProgressSettingResponse>> => {
    const response = await httpClient.put(`/manager/learning-progress-settings/${id}`, data);
    return response.data;
  },

  hideSetting: async (id: number): Promise<ApiResponse<void>> => {
    const response = await httpClient.patch(`/manager/learning-progress-settings/${id}/hide`);
    return response.data;
  },

  // Progress update
  updateManualProgress: async (data: LearnerProgressManualRequest): Promise<ApiResponse<LearnerProgressResultResponse[]>> => {
    const response = await httpClient.post("/manager/learner-progress/manual", data);
    return response.data;
  },

  updateBulkProgress: async (progressSettingId: number, courseIds: number[], file: File): Promise<ApiResponse<BulkJobResponse>> => {
    const formData = new FormData();
    formData.append("progressSettingId", progressSettingId.toString());
    courseIds.forEach(id => formData.append("courseIds", id.toString()));
    formData.append("file", file);

    const response = await httpClient.post("/manager/learner-progress/bulk", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  getBulkJobStatus: async (jobId: string): Promise<ApiResponse<BulkJobResponse>> => {
    const response = await httpClient.get(`/manager/learner-progress/bulk/status/${jobId}`);
    return response.data;
  },
};
