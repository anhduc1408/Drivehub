import { z } from 'zod';
import { globalTextField } from '../lib/validation';

// ============================================================
// BATCH (CLASS) VALIDATION SCHEMAS
// ============================================================

export const batchRequestSchema = z.object({
  name: globalTextField.max(255, 'Tên lớp không được vượt quá 255 ký tự'),
  courseId: z.number().optional().nullable(),
  examLocationId: z.number().optional().nullable(),
  capacity: z.number().int().min(1, 'Sĩ số phải lớn hơn 0').optional().nullable(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  note: z.string().optional().nullable(),
  status: z.enum(['DRAFTING', 'PENDING_APPROVAL', 'OPEN', 'LOCKED', 'DEACTIVATED', 'REJECTED']).optional(),
  version: z.number().optional(),
}).superRefine((data, ctx) => {
  const isSubmit = data.status === 'PENDING_APPROVAL';

  if (isSubmit) {
    if (!data.courseId) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Vui lòng chọn khóa học', path: ['courseId'] });
    if (!data.examLocationId) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Vui lòng chọn địa điểm thi', path: ['examLocationId'] });
    if (!data.capacity) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Sĩ số là bắt buộc', path: ['capacity'] });
    if (!data.startDate) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Ngày bắt đầu là bắt buộc', path: ['startDate'] });
    if (!data.endDate) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Ngày kết thúc là bắt buộc', path: ['endDate'] });
  }

  if (data.startDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(data.startDate);
    start.setHours(0, 0, 0, 0);
    if (start < today) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Không được chọn ngày trong quá khứ', path: ['startDate'] });
    }
  }

  if (data.startDate && data.endDate) {
    if (new Date(data.endDate) <= new Date(data.startDate)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Ngày kết thúc phải sau ngày bắt đầu', path: ['endDate'] });
    }
  }
});

export const batchReviewSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  rejectionNote: z.string().optional(),
  version: z.number(),
}).refine(data => {
  if (data.action === 'REJECT' && (!data.rejectionNote || data.rejectionNote.trim() === '')) {
    return false;
  }
  return true;
}, {
  message: 'Lý do từ chối là bắt buộc',
  path: ['rejectionNote'],
});

export const batchLockSchema = z.object({
  confirmName: z.string().min(1, 'Chuỗi xác nhận là bắt buộc'),
  version: z.number(),
});

export type BatchFormValues = z.infer<typeof batchRequestSchema>;
export type BatchReviewFormValues = z.infer<typeof batchReviewSchema>;
export type BatchLockFormValues = z.infer<typeof batchLockSchema>;
