export interface ProgressSettingResponse {
  progressSettingId: number;
  name: string;
  isActive: boolean;
}

export interface ProgressSettingRequest {
  name: string;
}

export interface LearnerProgressManualRequest {
  progressSettingId: number;
  courseIds: number[];
  cccdList: string[];
}

export interface LearnerProgressResultResponse {
  avatarUrl: string | null;
  cccd: string;
  fullName: string;
  phone: string;
  courseName: string;
  isSuccess: boolean;
  reason: string;
}

export interface BulkJobResponse {
  jobId: string;
  status: string;
  totalRows: number;
  processedRows: number;
  errors: LearnerProgressResultResponse[];
}
