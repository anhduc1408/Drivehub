// d:\SE_GRA_ELE\drivehub\frontend\src\types\healthCheckup.ts
export interface HealthCheckupLearnerResponse {
  enrollmentId: number;
  userId: number;
  fullName: string | null;
  email: string;
  phone: string;
  cccdNumber: string | null;
  classType: string | null;
  medicalExamDate: string | null; // yyyy-MM-dd
  medicalStatus: string | null;   // PENDING | VERIFIED | EXAM_SCHEDULED
  courseId: number | null;
  courseName: string | null;
  updatedAt: string; // ISO datetime – used for optimistic locking
  avatarUrl: string | null;
}

export interface SearchByDateRangeParams {
  fromDate: string; // yyyy-MM-dd
  toDate: string;   // yyyy-MM-dd
  page?: number;
  size?: number;
}

export interface StatusUpdateItem {
  enrollmentId: number;
  newStatus: 'PENDING' | 'VERIFIED';
  updatedAt: string; // ISO datetime for optimistic lock
}

export interface BulkUpdateStatusRequest {
  idempotencyKey: string;
  updates: StatusUpdateItem[];
}

export const MEDICAL_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Chưa xác nhận', color: 'yellow' },
  VERIFIED: { label: 'Đã xác nhận', color: 'green' },
  EXAM_SCHEDULED: { label: 'Đã xếp lịch thi', color: 'blue' },
  MEDICAL_MISSING: { label: 'Thiếu hồ sơ y tế', color: 'red' },
  MEDICAL_VALID: { label: 'Hồ sơ y tế hợp lệ', color: 'green' },
};
