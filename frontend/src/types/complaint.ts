import { z } from 'zod';

export interface ComplaintRequestDto {
  title: string;
  content: string;
  evidenceImage?: string;
}

export interface ComplaintResponseDto {
  complaintRequestId: number;
  submitterName: string;
  submitterRole: string;
  title: string;
  content: string;
  evidenceImage: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  notes: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export const complaintSchema = z.object({
  title: z.string()
    .min(5, 'Tiêu đề khiếu nại phải có ít nhất 5 ký tự')
    .max(200, 'Tiêu đề khiếu nại không được vượt quá 200 ký tự'),
  content: z.string()
    .min(10, 'Nội dung khiếu nại phải có ít nhất 10 ký tự')
    .max(2000, 'Nội dung khiếu nại không được vượt quá 2000 ký tự'),
  evidenceImage: z.string().optional(),
});

export type ComplaintFormValues = z.infer<typeof complaintSchema>;
