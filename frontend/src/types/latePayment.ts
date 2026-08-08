// c:\Code\DoAn\frontend\src\types\latePayment.ts
import { z } from 'zod';

export interface LatePaymentRequestDto {
  planId: number;
  expectedPayDate: string; // YYYY-MM-DD
  reason: string;
}

export interface LatePaymentResponseDto {
  latePaymentRequestId: number;
  learnerName: string;
  feePlanName: string;
  feePlanAmount: number;
  originalDueDate: string | null;
  expectedPayDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  rejectReason?: string | null;
}

export const latePaymentSchema = z.object({
  planId: z.string().min(1, 'Vui lòng chọn đợt học phí cần gia hạn'),
  expectedPayDate: z.string({ required_error: 'Vui lòng chọn hạn thanh toán mới' })
    .min(1, 'Vui lòng chọn hạn thanh toán mới')
    .refine((dateStr) => {
      const selected = new Date(dateStr);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return selected > today;
    }, 'Hạn thanh toán mới phải ở tương lai'),
  reason: z.string()
    .min(10, 'Lý do gia hạn phải có ít nhất 10 ký tự')
    .max(1000, 'Lý do gia hạn không được vượt quá 1000 ký tự'),
});

export type LatePaymentFormValues = z.infer<typeof latePaymentSchema>;
