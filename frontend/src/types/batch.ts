// ============================================================
// BATCH (CLASS) TYPES
// ============================================================

export type BatchStatus = 'DRAFTING' | 'PENDING_APPROVAL' | 'OPEN' | 'LOCKED' | 'DEACTIVATED' | 'REJECTED';

export interface Batch {
  batchId: number;
  name: string;
  courseId: number;
  courseName: string;
  examLocationId: number | null;
  examLocationName: string | null;
  capacity: number;
  currentLearners: number;
  startDate: string;
  endDate: string;
  note: string | null;
  status: BatchStatus;
  rejectionNote: string | null;
  hasPendingUpdate: boolean;
  createdBy: string;
  createdByName: string | null;
  updatedBy: string | null;
  updatedByName: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface BatchRequest {
  name: string;
  courseId?: number;
  examLocationId?: number;
  capacity?: number;
  startDate?: string;
  endDate?: string;
  note?: string;
  status?: string;
  version?: number;
}

export interface BatchReviewRequest {
  action: 'APPROVE' | 'REJECT';
  rejectionNote?: string;
  version: number;
}

export interface BatchLearnerRequest {
  learnerCourseIds: number[];
}

export interface BatchLockRequest {
  confirmName: string;
  version: number;
}

export interface EligibleLearner {
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  registrationId: number | null;
  courseId: number;
  courseName: string;
}

export interface PageResponse<T> {
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalElements: number;
  data: T[];
}
