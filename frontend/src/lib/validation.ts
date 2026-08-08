import { z } from 'zod';

// ============================================================
// GLOBAL FORM VALIDATION SCHEMAS
// ============================================================

export const globalTextField = z
  .string()
  .trim()
  .min(1, { message: 'Trường này không được để trống' });

export const globalEmailField = z
  .string()
  .min(1, { message: 'Trường này không được để trống' })
  .regex(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, {
    message: 'Email không đúng định dạng',
  });

export const globalPhoneField = z
  .string()
  .min(1, { message: 'Trường này không được để trống' })
  .regex(/^(0[3|5|7|8|9])+([0-9]{8})\b/, {
    message: 'Số điện thoại không hợp lệ (chuẩn VN)',
  });

export const globalPasswordField = z
  .string()
  .min(8, { message: 'Mật khẩu phải từ 8 ký tự, gồm chữ hoa, chữ thường và số' })
  .regex(/[A-Z]/, { message: 'Mật khẩu phải chứa ít nhất 1 chữ hoa' })
  .regex(/[a-z]/, { message: 'Mật khẩu phải chứa ít nhất 1 chữ thường' })
  .regex(/[0-9]/, { message: 'Mật khẩu phải chứa ít nhất 1 số' });

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(500, { message: 'Lý do hủy lịch không được vượt quá 500 ký tự' }).optional(),
});

