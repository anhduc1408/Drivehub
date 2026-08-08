import * as z from "zod";

export const progressSettingSchema = z.object({
  name: z.string()
    .min(1, { message: "Tên tiến trình không được để trống" })
    .max(100, { message: "Tên tiến trình không được vượt quá 100 ký tự" }),
});

export type ProgressSettingFormValues = z.infer<typeof progressSettingSchema>;

export const manualProgressSchema = z.object({
  progressSettingId: z.number().min(1, { message: "Vui lòng chọn Loại tiến độ học" }),
  courseIds: z.array(z.number()).min(1, { message: "Vui lòng chọn ít nhất một hạng học" }),
});

export type ManualProgressFormValues = z.infer<typeof manualProgressSchema>;
