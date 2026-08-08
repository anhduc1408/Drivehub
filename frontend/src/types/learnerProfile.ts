export type ProfileStatus = 
  | 'PENDING_SALE_REVIEW'
  | 'APPROVED_IDENTITY'
  | 'REJECTED'
  | 'CANCELLED'
  | 'DRAFTING'
  | 'READY_FOR_CLASS';

export interface ProfileApproveRequest {
  version: number;
  tempImageUrl: string;
  fullName: string;
  dob: string;
  address: string;
  cccdNumber: string;
}

export interface ProfileRejectRequest {
  rejectionReason: string;
  version: number;
}

export interface LearnerProfileResponse {
  learnerProfileId: number;
  learnerName: string;
  submittedAt: string;
  classType: string;
  vneidImage: string | null;
  cccdFrontImage: string | null;
  cccdBackImage: string | null;
  signatureImage: string | null;
  portraitImage: string | null;
  gplxImage: string | null;
  medicalExamDate: string | null;
  cccdNumber: string | null;
  dob: string | null;
  address: string | null;
  profileScore: number;
  isDatCompleted: boolean;
  profileStatus: ProfileStatus;
  rejectionReason: string | null;
  version: number;
}

export interface VneidExtractionResponse {
  fullName: string;
  dob: string;
  cccdNumber: string;
  address: string;
}
