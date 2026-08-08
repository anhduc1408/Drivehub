// c:\Code\DoAn\frontend\src\types\learningLocation.ts

export interface LearningLocation {
  learningLocationId: number;
  areaName: string;
  yardName: string;
  address: string;
  googleMapUrl: string;
  morningShift?: string;
  afternoonShift?: string;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
  isActive?: boolean;
}

export interface LearningLocationRequest {
  areaName: string;
  yardName: string;
  address?: string;
  googleMapUrl?: string;
  morningShift?: string;
  afternoonShift?: string;
}

export interface InstructorAssignmentRequest {
  instructorId: number;
  courseId: number;
}

export interface InstructorProfileResponse {
  instructorProfileId: number;
  instructorId: number;
  instructorName: string;
  instructorEmail: string;
  courseId?: number;
  courseName?: string;
  learningLocationId?: number;
  learningLocationName?: string;
  instructorAvatarUrl?: string | null;
  instructorPhone?: string | null;
}
