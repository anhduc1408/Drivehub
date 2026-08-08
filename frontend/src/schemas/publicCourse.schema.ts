// src/schemas/publicCourse.schema.ts
import { z } from 'zod';

/**
 * UC-06: Zod validation schemas for the public course catalog search form.
 * BR-3: page @Min(1), size @Min(1), price range optional.
 * BR-6: price values are non-negative integers (VNĐ, no decimals needed for display).
 */

// ─── Catalog Search / Filter Form ─────────────────────────────────────────────

export const catalogFilterSchema = z
  .object({
    keyword: z
      .string()
      .max(255, 'Từ khóa không được vượt quá 255 ký tự')
      .optional(),

    minCost: z
      .number({ invalid_type_error: 'Học phí tối thiểu phải là số' })
      .int('Học phí phải là số nguyên (VNĐ)')
      .min(0, 'Học phí tối thiểu không được âm')
      .optional(),

    maxCost: z
      .number({ invalid_type_error: 'Học phí tối đa phải là số' })
      .int('Học phí phải là số nguyên (VNĐ)')
      .min(0, 'Học phí tối đa không được âm')
      .optional(),

    page: z
      .number()
      .int()
      .min(1, 'Số trang phải ≥ 1')
      .optional()
      .default(1),

    size: z
      .number()
      .int()
      .min(1, 'Kích thước trang phải ≥ 1')
      .optional()
      .default(12),
  })
  .refine(
    (data) => {
      if (data.minCost !== undefined && data.maxCost !== undefined) {
        return data.minCost <= data.maxCost;
      }
      return true;
    },
    {
      message: 'Học phí tối thiểu không được lớn hơn học phí tối đa',
      path: ['minCost'],
    },
  );

export type CatalogFilterFormValues = z.infer<typeof catalogFilterSchema>;

// ─── Price range preset helper (used by the price select in the UI) ────────────

export const PRICE_PRESETS = [
  { label: 'Tất cả mức giá', minCost: undefined, maxCost: undefined },
  { label: 'Dưới 10.000.000 đ', minCost: 0, maxCost: 10_000_000 },
  { label: '10.000.000 đ – 15.000.000 đ', minCost: 10_000_000, maxCost: 15_000_000 },
  { label: 'Trên 15.000.000 đ', minCost: 15_000_001, maxCost: undefined },
] as const;

export type PricePresetLabel = (typeof PRICE_PRESETS)[number]['label'];
