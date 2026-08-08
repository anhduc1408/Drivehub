import { z } from 'zod';

export interface CancelRequestResponse {
  cancelRequestId: number;
  bookingId: number;
  learnerId: number;
  learnerName: string;
  learnerAvatar: string | null;
  courseName: string | null;
  bookingDate: string;
  timeSlot: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reason: string | null;
}

export interface RejectCancelRequest {
  reason: string;
}

export const rejectCancelSchema = z.object({
  reason: z.string()
    .min(1, 'Vui lòng nhập lý do từ chối')
    .max(500, 'Lý do không được vượt quá 500 ký tự'),
});

export type RejectCancelFormValues = z.infer<typeof rejectCancelSchema>;
