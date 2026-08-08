// c:/Code/DoAn/frontend/src/types/datCompletion.ts

export interface LearnerSearchResponse {
  userId: number;
  fullName: string | null;
  email: string;
  phone: string;
  avatarUrl: string | null;
  registrationId: number;
  courseId: number;
  courseName: string;
}

export interface DatCompletionRequestDto {
  learnerId: number;
  registrationId: number;
  note?: string;
}

export interface DatCompletionResponseDto {
  datCompletionRequestId: number;
  instructorId: number;
  instructorName: string | null;
  learnerId: number;
  learnerName: string | null;
  learnerEmail: string;
  learnerPhone: string;
  registrationId: number;
  courseName: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedByName: string | null;
  approvedAt: string | null;
  note: string | null;
  rejectReason?: string | null;
  createdAt: string;
}

export interface DatCompletionQueryParams {
  page?: number;
  size?: number;
  sortBy?: string;
  direction?: 'asc' | 'desc';
  search?: string;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL' | string;
}
