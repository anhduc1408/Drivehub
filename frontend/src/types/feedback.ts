// c:\Code\DoAn\frontend\src\types\feedback.ts

export interface FeedbackRequest {
  bookingId: number;
  rating: number;
  comment?: string;
  evidenceUrl?: string;
}

export interface FeedbackResponse {
  feedbackId: number;
  bookingId: number;
  learnerId: number;
  learnerName: string;
  instructorId: number;
  instructorName: string;
  rating: number;
  comment?: string;
  evidenceUrl?: string;
  createdAt: string;
}

export interface LearnerBookingHistoryResponse {
  bookingId: number;
  bookingDate: string;
  timeSlot: number;
  status: 'BOOKED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW' | 'PENDING_CANCEL';
  attendance: 'PRESENT' | 'ABSENT' | 'PENDING';
  instructorName?: string;
  hasFeedback: boolean;
  feedbackId?: number;
}
