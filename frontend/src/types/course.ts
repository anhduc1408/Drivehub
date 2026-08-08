import type { CourseStatus, CourseEditStatus } from './index';

export interface CourseFeeBatch {
  courseFeeBatchId?: number;
  name: string;
  cost: number;
  duration: number;
}

export interface Course {
  courseId: number;
  liveCourseId?: number;
  shadowDraftId?: number;
  shadowDraftStatus?: string;
  name: string;
  category: 'A1' | 'A' | 'B';
  description: string;
  content?: string;
  duration?: string;
  totalCost: number;
  image?: string;
  note?: string;
  status: CourseStatus;
  editStatus: CourseEditStatus;
  rejectionNote?: string;
  deactivationReason?: string;
  createdBy?: string;
  createdByName?: string;
  updatedBy: string;
  updatedByName?: string;
  createdAt: string;
  updatedAt: string;
  version: number;
  feeBatches: CourseFeeBatch[];
}

export interface CourseRequest {
  name: string;
  category: 'A1' | 'A' | 'B';
  description: string;
  content?: string;
  duration?: string;
  totalCost: number;
  image?: string;
  note?: string;
  status?: string;
  feeBatches?: Omit<CourseFeeBatch, 'courseFeeBatchId'>[];
}

export interface CourseReviewRequest {
  action: 'APPROVE' | 'REJECT';
  rejectionNote?: string;
  version: number;
}

// ============================================================
// UC-06: Public Course Catalog & Detail Types
// Mirrors: PublicCourseCardResponse, PublicCourseDetailResponse,
//          PublicFeeBatchResponse (backend DTOs - read-only, no auth)
// ============================================================

/** Mirrors PublicFeeBatchResponse.java — BR-6: cost rendered as VNĐ */
export interface PublicFeeBatch {
  courseFeeBatchId: number;
  name: string;
  cost: number;
  duration: number;
}

/** Mirrors PublicCourseCardResponse.java — used in catalog grid */
export interface PublicCourseCard {
  courseId: number;
  name: string;
  description: string;
  image: string | null;
  duration: string;
  totalCost: number;
  feeBatchCount: number;
  category: string;
}

/**
 * Mirrors PublicCourseDetailResponse.java
 * BR-4: ctaAction drives the CTA button label/behaviour per RBAC.
 */
export interface PublicCourseDetail {
  courseId: number;
  name: string;
  description: string;
  content: string;
  duration: string;
  totalCost: number;
  image: string | null;
  note: string | null;
  feeBatches: PublicFeeBatch[];
  category: string;
  /**
   * "REGISTER"       → Guest/User        → "Đăng ký ngay"
   * "VIEW_SCHEDULE"  → Learner           → "Xem lịch học"
   * "MANAGE"         → Manager           → "Quản lý khóa học"
   * "APPROVE_CENTER" → Owner             → "Trung tâm phê duyệt"
   * "DISABLED"       → Instructor / Sale → button disabled
   */
  ctaAction: 'REGISTER' | 'VIEW_SCHEDULE' | 'MANAGE' | 'APPROVE_CENTER' | 'DISABLED';
}

/** Query params for GET /api/public/courses (BR-3) */
export interface CatalogParams {
  page?: number;    // 1-indexed, default 1
  size?: number;    // default 12
  keyword?: string;
  category?: string;
  minCost?: number;
  maxCost?: number;
}

/** PageResponse<PublicCourseCard> shape returned by the backend */
export interface PublicCoursePage {
  data: PublicCourseCard[];
  totalElements: number;
  totalPages: number;
  pageNumber: number;
  pageSize: number;
}
