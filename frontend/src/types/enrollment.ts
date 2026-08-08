export enum CourseCategory {
  A1 = 'A1',
  A = 'A',
  B = 'B'
}

export interface EnrollmentSubmitRequest {
  courseId: number;
  classType: CourseCategory;

  vneidImgEnc?: string;
  cccdFrontEnc?: string;
  cccdBackEnc?: string;
  signatureImgEnc?: string;
  medicalExamDate?: Date | string | null;
  requestTheoryExemption: boolean;
  gplxImgEnc?: string;
  isDraft: boolean;
}

export interface EnrollmentResponse {
  enrollmentId?: number;
  courseId: number;
  courseName?: string;
  classType: string;
  profileStatus: string;
  medicalStatus?: string;
  medicalExamDate?: string;
  requestTheoryExemption?: boolean;
  legalSnapshot?: string;
  masterProfileId?: number;
  version?: number;
  imageQualityFlag?: string;
  createdAt?: string;
  hasCccdFront?: boolean;
  hasCccdBack?: boolean;
  hasVneid?: boolean;
  hasGplx?: boolean;
  hasSignature?: boolean;
  rejectionReason?: string;
}

/** Tóm tắt 1 khóa học đã đăng ký - dùng trong tab selector */
export interface RegistrationSummary {
  courseId: number;
  courseName: string;
  category: string; // 'A1' | 'A' | 'B'
  existingEnrollment: EnrollmentResponse | null;
}

export interface EnrollmentContextResponse {
  targetCourseId: number | null;
  targetClassType: string | null;
  prefillData: EnrollmentResponse | null;
  existingEnrollment: EnrollmentResponse | null;
  registrations: RegistrationSummary[];
}

/** Nhãn hiển thị cho trạng thái hồ sơ */
export const PROFILE_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  DRAFTING: { label: 'Bản nháp', color: 'gray' },
  PENDING_SALE_REVIEW: { label: 'Đang chờ duyệt', color: 'yellow' },
  APPROVED_IDENTITY: { label: 'Đã xác thực', color: 'green' },
  REJECTED: { label: 'Bị từ chối', color: 'red' },
};
