import { z } from 'zod';
import { globalTextField } from '../lib/validation';

export const courseFeeBatchSchema = z.object({
  name: globalTextField.max(100, 'Tên cấu hình phí không được vượt quá 100 ký tự'),
  cost: z.number({ required_error: 'Chi phí là bắt buộc' }).min(10000, 'Chi phí phải lớn hơn hoặc bằng 10.000 VNĐ'),
  duration: z.number({ required_error: 'Thời lượng là bắt buộc' }).int().min(0, 'Thời lượng (ngày) phải lớn hơn hoặc bằng 0'),
});

export const courseRequestSchema = z.object({
  category: z.enum(['A1', 'A', 'B'], {
    errorMap: () => ({ message: 'Vui lòng chọn hạng xe' }),
  }),
  name: globalTextField.max(255, 'Tên khóa học không được vượt quá 255 ký tự'),
  description: globalTextField.max(255, 'Mô tả không được vượt quá 255 ký tự'),
  content: z.string({ required_error: 'Nội dung chi tiết là bắt buộc' }).min(1, 'Nội dung chi tiết là bắt buộc'),
  duration: z.string({ required_error: 'Thời lượng là bắt buộc' }).min(1, 'Thời lượng là bắt buộc').max(100, 'Thời lượng không được vượt quá 100 ký tự'),
  totalCost: z.number({ required_error: 'Tổng chi phí là bắt buộc' }).min(100000, 'Tổng chi phí phải lớn hơn hoặc bằng 100.000 VNĐ'),
  image: z.string({ required_error: 'Hình ảnh là bắt buộc' }).min(1, 'Hình ảnh là bắt buộc').max(255, 'URL hình ảnh không được vượt quá 255 ký tự'),
  note: z.string({ required_error: 'Ghi chú là bắt buộc' }).min(1, 'Ghi chú là bắt buộc'),
  status: z.enum(['DRAFT', 'PENDING_APPROVAL', 'PUBLISHED', 'REJECTED', 'DEACTIVATED']).optional(),
  feeBatches: z.array(courseFeeBatchSchema).optional(),
});

export const courseReviewRequestSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  rejectionNote: z.string().optional()
}).refine(data => {
  if (data.action === 'REJECT' && (!data.rejectionNote || data.rejectionNote.trim() === '')) {
    return false;
  }
  return true;
}, {
  message: 'Lý do từ chối là bắt buộc',
  path: ['rejectionNote'],
});

export type CourseFormValues = z.infer<typeof courseRequestSchema>;
export type CourseReviewFormValues = z.infer<typeof courseReviewRequestSchema>;
