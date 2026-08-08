import { useEffect, useState } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui';
import { DatePicker } from '@/components/ui/DatePicker';
import { batchRequestSchema, type BatchFormValues } from '@/schemas/batch.schema';
import { useCreateBatch, useUpdateBatch } from '@/hooks/useBatch';
import { useCourses } from '@/hooks/useCourse';
import type { Batch } from '@/types/batch';
import { useToastStore } from '@/store';

// ============================================================
// CLASS FORM MODAL — Create/Edit class, reuses Modal + RHF + Zod
// Pattern mirrored from CourseFormModal but with class-specific fields
// ============================================================

interface ClassFormModalProps {
  open: boolean;
  onClose: () => void;
  batch?: Batch | null;
}

export default function ClassFormModal({ open, onClose, batch }: ClassFormModalProps) {
  const isEditing = !!batch;
  const isReadOnly = batch?.status === 'PENDING_APPROVAL' || batch?.status === 'LOCKED' || batch?.status === 'DEACTIVATED' || batch?.hasPendingUpdate;

  const createMutation = useCreateBatch();
  const updateMutation = useUpdateBatch();

  const { data: coursesData } = useCourses({ page: 1, size: 100, status: 'PUBLISHED' });
  const activeCourses = coursesData?.data || [];

  // Load exam locations
  const [examLocations, setExamLocations] = useExamLocationsState();

  const {
    register,
    handleSubmit,
    reset,
    control,
    getValues,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<BatchFormValues>({
    resolver: zodResolver(batchRequestSchema),
    defaultValues: {
      name: '',
      courseId: undefined,
      examLocationId: undefined,
      capacity: 30,
      startDate: '',
      endDate: '',
      note: '',
      status: 'DRAFTING',
    },
  });

  useEffect(() => {
    if (batch) {
      reset({
        name: batch.name,
        courseId: batch.courseId,
        examLocationId: batch.examLocationId ?? undefined,
        capacity: batch.capacity,
        startDate: batch.startDate,
        endDate: batch.endDate,
        note: batch.note || '',
        status: batch.status as 'DRAFTING' | 'PENDING_APPROVAL',
        version: batch.version,
      });
    } else {
      reset({
        name: '',
        courseId: undefined,
        examLocationId: undefined,
        capacity: 30,
        startDate: '',
        endDate: '',
        note: '',
        status: 'DRAFTING',
      });
    }
  }, [batch, reset]);

  const currentStartDate = useWatch({
    control,
    name: 'startDate',
  });

  const { success, error: toastError } = useToastStore();

  const onSubmit = async (data: BatchFormValues, asDraft: boolean) => {
    try {
      const payload = { 
        ...data, 
        courseId: data.courseId ?? undefined,
        examLocationId: data.examLocationId ?? undefined,
        capacity: data.capacity ?? undefined,
        startDate: data.startDate ?? undefined,
        endDate: data.endDate ?? undefined,
        note: data.note ?? undefined,
        status: asDraft ? 'DRAFTING' : 'PENDING_APPROVAL' 
      };

      if (isEditing && batch) {
        await updateMutation.mutateAsync({ id: batch.batchId, data: { ...payload, version: batch.version } as any });
        success('Thành công', batch.status === 'OPEN' ? 'Đã gửi yêu cầu cập nhật' : 'Đã cập nhật lớp học');
      } else {
        await createMutation.mutateAsync(payload as any);
        success('Thành công', asDraft ? 'Đã lưu bản nháp' : 'Đã gửi yêu cầu tạo lớp');
      }
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Có lỗi xảy ra';
      toastError('Lỗi', msg);
    }
  };

  const title = isReadOnly
    ? 'Chi tiết lớp học'
    : isEditing
      ? batch?.status === 'OPEN' ? 'Yêu cầu cập nhật lớp học' : 'Chỉnh sửa lớp học'
      : 'Tạo lớp học mới';

  return (
    <Modal open={open} onClose={onClose} title={title} size="xl">
      <form 
        onSubmit={handleSubmit(
          (d) => onSubmit(d, false),
          (errors) => {
            console.error("Form Validation Errors:", errors);
            const firstError = Object.values(errors)[0];
            if (firstError?.message) {
              toastError('Lỗi xác thực', String(firstError.message));
            } else {
              toastError('Lỗi xác thực', "Vui lòng kiểm tra lại thông tin");
            }
          }
        )} 
        className="space-y-4"
      >
        {/* Tên lớp */}
        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">Tên lớp <span className="text-red-500">*</span></label>
          <input
            {...register('name')}
            disabled={isReadOnly}
            className="w-full h-10 px-3 bg-surface border border-gray-300 rounded-lg text-sm text-on-surface focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none disabled:bg-gray-100 disabled:text-gray-500"
            placeholder="VD: Lớp B2 - K01"
          />
          {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
        </div>

        {/* Khóa học */}
        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">Khóa học <span className="text-red-500">*</span></label>
          <Controller
            name="courseId"
            control={control}
            render={({ field }) => (
              <select
                value={field.value ?? ''}
                onChange={(e) => field.onChange(Number(e.target.value))}
                disabled={isReadOnly || (isEditing && batch?.status !== 'DRAFTING' && batch?.status !== 'REJECTED')}
                className="w-full h-10 px-3 bg-surface border border-gray-300 rounded-lg text-sm text-on-surface focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none disabled:bg-gray-100 disabled:text-gray-500"
              >
                <option value="">Chọn khóa học...</option>
                {activeCourses.map((c) => (
                  <option key={c.courseId} value={c.courseId}>{c.name}</option>
                ))}
              </select>
            )}
          />
          {errors.courseId && <p className="text-red-500 text-xs mt-1">{errors.courseId.message}</p>}
        </div>

        {/* Địa điểm thi */}
        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">Địa điểm thi <span className="text-red-500">*</span></label>
          <Controller
            name="examLocationId"
            control={control}
            render={({ field }) => (
              <select
                value={field.value ?? ''}
                onChange={(e) => field.onChange(Number(e.target.value))}
                disabled={isReadOnly}
                className="w-full h-10 px-3 bg-surface border border-gray-300 rounded-lg text-sm text-on-surface focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none disabled:bg-gray-100 disabled:text-gray-500"
              >
                <option value="">Chọn địa điểm thi...</option>
                {examLocations.map((el) => (
                  <option key={el.id} value={el.id}>{el.name}</option>
                ))}
              </select>
            )}
          />
          {errors.examLocationId && <p className="text-red-500 text-xs mt-1">{errors.examLocationId.message}</p>}
        </div>

        {/* Sĩ số */}
        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">Sĩ số tối đa <span className="text-red-500">*</span></label>
          <Controller
            name="capacity"
            control={control}
            render={({ field }) => (
              <input
                type="number"
                min={1}
                value={field.value ?? ''}
                onChange={(e) => field.onChange(Number(e.target.value))}
                disabled={isReadOnly}
                className="w-full h-10 px-3 bg-surface border border-gray-300 rounded-lg text-sm text-on-surface focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none disabled:bg-gray-100 disabled:text-gray-500"
                placeholder="30"
              />
            )}
          />
          {errors.capacity && <p className="text-red-500 text-xs mt-1">{errors.capacity.message}</p>}
        </div>

        {/* Ngày */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Ngày bắt đầu <span className="text-red-500">*</span></label>
            <Controller
              name="startDate"
              control={control}
              render={({ field }) => (
                <DatePicker
                  value={field.value ?? undefined}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder="Ngày/Tháng/Năm"
                  minDate={new Date()}
                />
              )}
            />
            {errors.startDate && <p className="text-red-500 text-xs mt-1">{errors.startDate.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Ngày kết thúc <span className="text-red-500">*</span></label>
            <Controller
              name="endDate"
              control={control}
              render={({ field }) => (
                <DatePicker
                  value={field.value ?? undefined}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder="Ngày/Tháng/Năm"
                  minDate={currentStartDate ? new Date(currentStartDate) : new Date()}
                />
              )}
            />
            {errors.endDate && <p className="text-red-500 text-xs mt-1">{errors.endDate.message}</p>}
          </div>
        </div>

        {/* Ghi chú */}
        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">Ghi chú</label>
          <textarea
            {...register('note')}
            disabled={isReadOnly}
            rows={3}
            className="w-full px-3 py-2 bg-surface border border-gray-300 rounded-lg text-sm text-on-surface focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none resize-none disabled:bg-gray-100 disabled:text-gray-500"
            placeholder="Ghi chú thêm..."
          />
        </div>

        {/* Rejection note */}
        {batch?.rejectionNote && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm font-medium text-red-800">Lý do từ chối:</p>
            <p className="text-sm text-red-700 mt-1">{batch.rejectionNote}</p>
          </div>
        )}

        {/* Actions */}
        {!isReadOnly && (
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button variant="outline" type="button" onClick={onClose}>Hủy</Button>
            {(!isEditing || batch?.status === 'DRAFTING' || batch?.status === 'REJECTED') && (
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  const d = getValues();
                  if (!d.name || d.name.trim() === '') {
                    setError('name', { type: 'manual', message: 'Tên lớp là bắt buộc ngay cả khi lưu nháp' });
                    return;
                  }
                  clearErrors();
                  
                  const sanitizedD = {
                    ...d,
                    courseId: d.courseId || undefined,
                    examLocationId: d.examLocationId || undefined,
                    capacity: d.capacity || undefined,
                    startDate: d.startDate || undefined,
                    endDate: d.endDate || undefined,
                  };

                  onSubmit(sanitizedD as BatchFormValues, true);
                }}
                disabled={isSubmitting || createMutation.isPending || updateMutation.isPending}
              >
                Lưu nháp
              </Button>
            )}
            <Button
              type="submit"
              disabled={isSubmitting || createMutation.isPending || updateMutation.isPending}
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {isEditing
                ? batch?.status === 'OPEN' ? 'Gửi yêu cầu cập nhật' : 'Gửi duyệt'
                : 'Gửi duyệt'}
            </Button>
          </div>
        )}
      </form>
    </Modal>
  );
}

// ─── Tiny hook to load exam locations ──────────────────────────────
function useExamLocationsState() {
  const [examLocations, setExamLocations] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const { default: httpClient } = await import('@/lib/httpClient');
        const res = await httpClient.get('/exam-locations?page=1&size=100&status=ACTIVE');
        const data = res.data?.result?.data || res.data?.data || [];
        setExamLocations(data.map((el: any) => ({ id: el.examLocationId, name: el.name })));
      } catch (e) {
        console.error('Failed to load exam locations', e);
      }
    };
    load();
  }, []);

  return [examLocations, setExamLocations] as const;
}

