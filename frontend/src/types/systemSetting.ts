// c:\Code\DoAn\frontend\src\types\systemSetting.ts

export interface SystemSetting {
  settingKey: string;
  settingValue: string;
  description: string;
}

export interface SystemSettingRequest {
  settingKey: string;
  settingValue: string;
  description?: string;
}

export interface ExamConfig {
  randomQuestions: number;
  timeLimit: number;
  passingScore: number;
  totalQuestions: number;
}

export interface BulkCancelResponse {
  message: string;
  cancelledCount: number;
}
