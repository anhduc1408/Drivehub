import { z } from 'zod';
import { CourseCategory } from '../types/enrollment';

export const enrollmentSubmitSchema = z.object({
  courseId: z.number().min(1, "Mã khóa học là bắt buộc"),
  classType: z.nativeEnum(CourseCategory),
  vneidImgEnc: z.string().optional().nullable(),
  cccdFrontEnc: z.string().optional().nullable(),
  cccdBackEnc: z.string().optional().nullable(),
  signatureImgEnc: z.string().optional().nullable(),
  medicalExamDate: z.union([z.date(), z.string()]).optional().nullable(),
  requestTheoryExemption: z.boolean().default(false),
  gplxImgEnc: z.string().optional().nullable(),
  isDraft: z.boolean().default(false),
}).superRefine((data, ctx) => {
  if (!data.isDraft) {
    if (!data.cccdFrontEnc) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Ảnh CCCD mặt trước là bắt buộc", path: ["cccdFrontEnc"] });
    }
    if (!data.cccdBackEnc) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Ảnh CCCD mặt sau là bắt buộc", path: ["cccdBackEnc"] });
    }
    if (!data.signatureImgEnc) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Chữ ký là bắt buộc", path: ["signatureImgEnc"] });
    }
  }

  if (data.classType === CourseCategory.A || data.classType === CourseCategory.A1) {
    if (!data.medicalExamDate && !data.isDraft) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Ngày khám sức khỏe là bắt buộc cho khóa học xe máy",
        path: ["medicalExamDate"],
      });
    }
    if (data.medicalExamDate) {
      const examDate = new Date(data.medicalExamDate);
      const today = new Date();
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(today.getMonth() - 6);
      if (examDate > today || examDate < sixMonthsAgo) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ngày khám sức khỏe phải trong vòng 6 tháng gần nhất",
          path: ["medicalExamDate"],
        });
      }
    }
  }
  
  if (data.requestTheoryExemption && !data.isDraft) {
    if (!data.gplxImgEnc) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Ảnh GPLX là bắt buộc để miễn thi lý thuyết",
        path: ["gplxImgEnc"],
      });
    }
  }
});

export type EnrollmentSubmitFormValues = z.infer<typeof enrollmentSubmitSchema>;
