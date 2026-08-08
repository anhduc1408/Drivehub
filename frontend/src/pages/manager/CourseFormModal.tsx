import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle, Plus, Trash2, UploadCloud,
  CreditCard, Image as ImageIcon, ShieldCheck, XCircle
} from 'lucide-react';
import { courseRequestSchema, type CourseFormValues } from '@/schemas/course.schema';
import { useCreateCourse, useUpdateCourse } from '@/hooks/useCourse';
import { useToast } from '@/hooks/useToast';
import { Modal } from '@/components/ui/Modal';
import type { Course } from '@/types/course';

interface CourseFormModalProps {
  open: boolean;
  onClose: () => void;
  course: Course | null;
}

export default function CourseFormModal({ open, onClose, course }: CourseFormModalProps) {
  const createCourse = useCreateCourse();
  const updateCourse = useUpdateCourse();
  const { success: toastSuccess, error: toastError } = useToast();

  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const { register, control, handleSubmit, watch, setValue, reset, trigger, formState: { errors } } = useForm<CourseFormValues>({
    resolver: zodResolver(courseRequestSchema),
    defaultValues: {
      name: '',
      category: undefined,
      description: '',
      totalCost: 0,
      feeBatches: [],
      status: 'PENDING_APPROVAL',
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'feeBatches'
  });

  useEffect(() => {
    if (open) {
      if (course) {
        reset({
          name: course.name,
          category: course.category as any,
          description: course.description,
          totalCost: course.totalCost,
          status: (course.status as any) || 'PENDING_APPROVAL',
          content: course.content || '',
          duration: course.duration ? course.duration.replace(' tháng', '').trim() : '',
          image: course.image || '',
          note: course.note || '',
          feeBatches: course.feeBatches?.map(fb => ({
            name: fb.name,
            cost: fb.cost,
            duration: fb.duration,
          })) || []
        });
        setPreviewImage(course.image || null);
      } else {
        reset({
          name: '',
          category: undefined,
          description: '',
          totalCost: 0,
          feeBatches: [],
          status: 'PENDING_APPROVAL',
        });
        setPreviewImage(null);
      }
    }
  }, [open, course, reset]);

  const watchAllFields = watch();
  const totalCost = watchAllFields.totalCost || 0;
  const currentBatches = watchAllFields.feeBatches || [];

  const sumBatches = currentBatches.reduce((acc, curr) => acc + (curr.cost || 0), 0);
  const isInstallmentsValid = currentBatches.length === 0 || sumBatches === totalCost;

  const [imageFile, setImageFile] = useState<File | undefined>();
  const [isSavingDraft, setIsSavingDraft] = useState(false);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toastError('File quá lớn. Vui lòng chọn file dưới 5MB');
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        setPreviewImage(event.target?.result as string);
        setValue('image', 'https://placeholder.image/uploaded'); // Mocking image upload URL for validation
      };
      reader.readAsDataURL(file);
    }
  };

  const processSubmit = async (data: any, isDraft: boolean) => {
    if (data.feeBatches && data.feeBatches.length > 0) {
      const sum = data.feeBatches.reduce((acc: number, curr: any) => acc + (curr.cost || 0), 0);
      if (sum !== data.totalCost && !isDraft) {
        toastError('Tổng các đợt thanh toán phải khớp với tổng học phí.');
        return;
      }
    }

    let payload = {
      ...data,
      category: data.category === '' ? null : data.category,
      status: isDraft ? 'DRAFT' : 'PENDING_APPROVAL',
      version: course?.version
    };

    if (payload.duration && !payload.duration.includes('tháng')) {
      payload.duration = `${payload.duration} tháng`;
    }

    if (!payload.feeBatches || payload.feeBatches.length === 0) {
      payload.feeBatches = [
        {
          name: 'Thanh toán một lần',
          cost: data.totalCost || 0,
          duration: 0
        }
      ];
    } else {
      payload.feeBatches[0].duration = 0;
    }

    try {
      if (course) {
        await updateCourse.mutateAsync({ id: course.courseId, data: payload as any, imageFile });
        toastSuccess('Cập nhật khóa học thành công!');
      } else {
        await createCourse.mutateAsync({ data: payload as any, imageFile } as any);
        toastSuccess(isDraft ? 'Đã lưu bản nháp' : 'Khóa học đã được tạo thành công!');
      }
      onClose();
    } catch (error: any) {
      const status = error.response?.status;
      const data = error.response?.data;
      if (status === 409) {
        if (data?.code === 409) {
          toastError('Dữ liệu đã bị thay đổi bởi người khác, vui lòng tải lại trang.');
        } else {
          toastError(data?.message || 'Dữ liệu bị trùng lặp.');
        }
      } else if (status === 429) {
        toastError('Bạn đang thao tác quá nhanh, vui lòng thử lại sau.');
      } else {
        toastError(data?.message || 'Có lỗi xảy ra khi lưu khóa học');
      }
    }
  };

  const onSubmit = async (data: CourseFormValues) => {
    await processSubmit(data, false);
  };

  const onSaveDraft = async () => {
    // Validate only basic fields for draft
    const isValid = await trigger(['name', 'category']);
    if (!isValid) {
      toastError("Vui lòng điền 'Tên khóa học' và 'Hạng xe' trước khi lưu nháp.");
      return;
    }
    
    setIsSavingDraft(true);
    try {
      const data = watch();
      await processSubmit(data, true);
    } finally {
      setIsSavingDraft(false);
    }
  };

  const isReadOnly = course?.status === 'PENDING_APPROVAL' || course?.status === 'DEACTIVATED';
  const isDeactivated = course?.status === 'DEACTIVATED';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={course ? (isReadOnly ? "Xem khóa học" : "Chỉnh sửa khóa học") : "Tạo khóa học mới"}
      description="Điền thông tin chi tiết để thiết lập lộ trình đào tạo lái xe chuyên nghiệp tại DriveHub."
      size="full"
    >
      {isReadOnly && !isDeactivated && (
        <div className="bg-yellow-50 text-yellow-800 p-4 -mx-6 -mt-2 mb-6 border-y border-yellow-200 text-sm flex items-center gap-2">
          <AlertCircle size={18} />
          Khóa học đang ở trạng thái chờ duyệt. Bạn không thể chỉnh sửa lúc này. Vui lòng hủy duyệt để chỉnh sửa.
        </div>
      )}
      {isDeactivated && (
        <div className="bg-gray-50 text-gray-800 p-4 -mx-6 -mt-2 mb-6 border-y border-gray-200 text-sm flex items-center gap-2">
          <AlertCircle size={18} />
          Khóa học đã ngừng hoạt động. Chỉ có thể xem thông tin.
        </div>
      )}
      {course?.rejectionNote && !isReadOnly && (
        <div className="bg-red-50 text-red-800 p-4 -mx-6 -mt-2 mb-6 border-y border-red-200 text-sm flex flex-col gap-1">
          <div className="flex items-center gap-2 font-semibold">
            <XCircle size={18} />
            Yêu cầu phê duyệt trước đó đã bị từ chối
          </div>
          <p className="ml-6.5 text-red-700 ml-[26px]">Lý do: {course.rejectionNote}</p>
        </div>
      )}
      <form className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="course-form">
        {/* Left Column: Form Inputs */}
        <fieldset disabled={isReadOnly} className="lg:col-span-8 space-y-6 max-h-[70vh] overflow-y-auto pr-2">
          {/* General Information Card */}
          <section className="bg-surface border border-gray-200 rounded-xl p-6 shadow-md">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-on-surface">
              <AlertCircle size={20} className="text-primary" />
              Thông tin cơ bản
            </h2>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="category">Hạng xe *</label>
                  <select
                    className={`w-full bg-surface border ${errors.category ? 'border-red-500 focus:ring-red-500' : 'border-gray-200 focus:ring-blue-500'} rounded-lg p-3 focus:ring-2 focus:border-transparent transition-all outline-none`}
                    id="category"
                    {...register('category')}
                  >
                    <option value="">Chọn hạng xe</option>
                    <option value="A1">Hạng A1</option>
                    <option value="A">Hạng A</option>
                    <option value="B">Hạng B</option>
                  </select>
                  {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>}
                </div>
                <div className="md:col-span-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="name">Tên khóa học *</label>
                  <input
                    className={`w-full bg-surface border ${errors.name ? 'border-red-500 focus:ring-red-500' : 'border-gray-200 focus:ring-blue-500'} rounded-lg p-3 focus:ring-2 focus:border-transparent transition-all outline-none`}
                    id="name"
                    placeholder="Ví dụ: Khóa học lái xe hạng B2 - Chuyên sâu"
                    {...register('name')}
                  />
                  {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="description">Mô tả ngắn *</label>
                <textarea
                  className={`w-full bg-surface border ${errors.description ? 'border-red-500 focus:ring-red-500' : 'border-gray-200 focus:ring-blue-500'} rounded-lg p-3 focus:ring-2 focus:border-transparent transition-all outline-none`}
                  id="description"
                  placeholder="Mô tả ngắn gọn về khóa học (tối đa 255 ký tự)..."
                  rows={2}
                  {...register('description')}
                />
                {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="content">Nội dung chi tiết *</label>
                <textarea
                  className={`w-full bg-surface border ${errors.content ? 'border-red-500 focus:ring-red-500' : 'border-gray-200 focus:ring-blue-500'} rounded-lg p-3 focus:ring-2 focus:border-transparent transition-all outline-none`}
                  id="content"
                  placeholder="Mô tả đầy đủ nội dung học tập, lộ trình, quyền lợi..."
                  rows={4}
                  {...register('content')}
                />
                {errors.content && <p className="text-red-500 text-xs mt-1">{errors.content.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Thời lượng (tháng) *</label>
                  <input
                    type="number"
                    step="0.5"
                    className={`w-full bg-surface border ${errors.duration ? 'border-red-500 focus:ring-red-500' : 'border-gray-200 focus:ring-blue-500'} rounded-lg p-3 focus:ring-2 focus:border-transparent transition-all outline-none disabled:bg-background`}
                    placeholder="Ví dụ: 3.5"
                    {...register('duration')}
                  />
                  {errors.duration && <p className="text-red-500 text-xs mt-1">{errors.duration.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú *</label>
                  <input
                    className={`w-full bg-surface border ${errors.note ? 'border-red-500 focus:ring-red-500' : 'border-gray-200 focus:ring-blue-500'} rounded-lg p-3 focus:ring-2 focus:border-transparent transition-all outline-none`}
                    placeholder="Những lưu ý dành cho học viên..."
                    {...register('note')}
                  />
                  {errors.note && <p className="text-red-500 text-xs mt-1">{errors.note.message}</p>}
                </div>
              </div>
              <div>
                <span className="block text-sm font-medium text-gray-700 mb-1">Hình ảnh khóa học *</span>
                {previewImage ? (
                  <div className="relative border-2 border-gray-200 rounded-xl overflow-hidden group">
                    <img src={previewImage} alt="Preview" className="w-full h-48 object-cover" />
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        className="bg-surface text-on-surface px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 hover:bg-background transition-colors"
                        onClick={() => document.getElementById('imageUpload')?.click()}
                      >
                        <UploadCloud size={16} /> Thay đổi hình ảnh
                      </button>
                    </div>
                    <input accept="image/*" className="hidden" id="imageUpload" type="file" onChange={handleImageUpload} />
                  </div>
                ) : (
                  <div
                    className={`border-2 border-dashed ${errors.image ? 'border-red-500' : 'border-gray-200'} rounded-xl p-6 text-center bg-background hover:bg-background transition-colors cursor-pointer`}
                    onClick={() => document.getElementById('imageUpload')?.click()}
                  >
                    <UploadCloud className={`mx-auto mb-2 ${errors.image ? 'text-red-400' : 'text-disabled'}`} size={32} />
                    <p className="text-sm text-on-surface-variant">Kéo thả hoặc <span className="text-primary font-bold">nhấn để tải lên</span></p>
                    <p className="text-xs text-disabled mt-1">PNG, JPG (Tối đa 5MB)</p>
                    <input accept="image/*" className="hidden" id="imageUpload" type="file" onChange={handleImageUpload} />
                  </div>
                )}
                {errors.image && <p className="text-red-500 text-xs mt-1">{errors.image.message}</p>}
              </div>
            </div>
          </section>

          {/* Pricing & Installments Card */}
          <section className="bg-surface border border-gray-200 rounded-xl p-6 shadow-md">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-on-surface">
              <CreditCard size={20} className="text-primary" />
              Học phí & Thanh toán
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="totalFee">Tổng học phí (VNĐ) *</label>
                <div className="relative">
                  <input
                    className={`w-full bg-surface border ${errors.totalCost ? 'border-red-500 focus:ring-red-500' : 'border-gray-200 focus:ring-blue-500'} rounded-lg p-3 pr-12 font-bold text-lg focus:ring-2 outline-none`}
                    id="totalFee"
                    type="text"
                    value={watchAllFields.totalCost ? watchAllFields.totalCost.toLocaleString('vi-VN') : ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      setValue('totalCost', val ? parseInt(val) : 0, { shouldValidate: true });
                    }}
                    placeholder="0"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant font-medium">đ</span>
                </div>
                {errors.totalCost && <p className="text-red-500 text-xs mt-1">{errors.totalCost.message}</p>}
              </div>

              {/* Installment Section */}
              <div className="pt-4">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-sm font-medium text-gray-700">Lộ trình đóng học phí</h3>
                  <button
                    className="flex items-center gap-1 text-primary hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors text-sm font-medium"
                    onClick={() => append({ name: '', cost: 0, duration: 1 })}
                    type="button"
                  >
                    <Plus size={16} />
                    Thêm giai đoạn
                  </button>
                </div>

                {fields.length > 0 && (
                  <div className="space-y-3 bg-background rounded-xl p-4 border border-gray-200">
                    {fields.map((item, index) => (
                      <div key={item.id} className="flex gap-3 items-start py-2 border-b border-gray-200 last:border-0">
                        <div className="flex-1">
                          <input
                            className={`w-full bg-surface border ${errors.feeBatches?.[index]?.name ? 'border-red-500' : 'border-gray-200'} rounded p-2 text-sm outline-none focus:ring-1 focus:ring-blue-500`}
                            placeholder={`Tên giai đoạn (VD: Đợt ${index + 1})`}
                            {...register(`feeBatches.${index}.name` as const)}
                          />
                          {errors.feeBatches?.[index]?.name && <p className="text-red-500 text-xs mt-1">{errors.feeBatches[index]?.name?.message}</p>}
                        </div>
                        <div className="w-40">
                          <div className="relative">
                            <input
                              type="text"
                              className={`w-full bg-surface border ${errors.feeBatches?.[index]?.cost ? 'border-red-500' : 'border-gray-200'} rounded p-2 text-sm outline-none pr-6 focus:ring-1 focus:ring-blue-500`}
                              placeholder="Số tiền"
                              value={watchAllFields.feeBatches?.[index]?.cost ? watchAllFields.feeBatches[index].cost.toLocaleString('vi-VN') : ''}
                              onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, '');
                                setValue(`feeBatches.${index}.cost`, val ? parseInt(val) : 0, { shouldValidate: true });
                              }}
                            />
                            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-on-surface-variant">đ</span>
                          </div>
                          {errors.feeBatches?.[index]?.cost && <p className="text-red-500 text-xs mt-1">{errors.feeBatches[index]?.cost?.message}</p>}
                        </div>
                        <div className="w-28">
                          {index === 0 ? (
                            <div className="w-full bg-background rounded border border-gray-200 p-2 text-sm text-on-surface-variant text-center">
                              Lúc đăng ký
                              <input type="hidden" {...register(`feeBatches.${index}.duration` as const, { valueAsNumber: true })} value={0} />
                            </div>
                          ) : (
                            <>
                              <div className="relative">
                                <input
                                  type="number"
                                  className={`w-full bg-surface border ${errors.feeBatches?.[index]?.duration ? 'border-red-500' : 'border-gray-200'} rounded p-2 text-sm outline-none pr-8 focus:ring-1 focus:ring-blue-500`}
                                  placeholder="Ngày"
                                  {...register(`feeBatches.${index}.duration` as const, { valueAsNumber: true })}
                                />
                                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-on-surface-variant">ngày</span>
                              </div>
                              {errors.feeBatches?.[index]?.duration && <p className="text-red-500 text-xs mt-1">{errors.feeBatches[index]?.duration?.message}</p>}
                            </>
                          )}
                        </div>
                        <button
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                          onClick={() => remove(index)}
                          type="button"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {fields.length > 0 && !isInstallmentsValid && (
                  <div className="mt-2">
                    <p className="text-red-500 text-sm flex items-center gap-1">
                      <AlertCircle size={16} />
                      Tổng các giai đoạn ({sumBatches.toLocaleString('vi-VN')} đ) phải bằng tổng học phí ({totalCost.toLocaleString('vi-VN')} đ).
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>
        </fieldset>

        <aside className="lg:col-span-4">
          <div className="space-y-6">
            <div className="bg-surface rounded-xl p-6 shadow-md border border-gray-200">
              <h3 className="text-lg font-semibold mb-4 text-on-surface">Xem trước khóa học</h3>
              <div className="rounded-xl overflow-hidden bg-background aspect-video mb-4 relative border border-gray-200">
                {previewImage ? (
                  <img src={previewImage} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-disabled">
                    <ImageIcon size={32} />
                    <span className="text-sm mt-2">Chưa có ảnh</span>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <p className="text-lg font-bold text-on-surface truncate">
                  {watchAllFields.name || "Tên khóa học"}
                </p>
                <p className="text-sm text-on-surface-variant line-clamp-3 min-h-[60px]">
                  {watchAllFields.description || "Mô tả khóa học sẽ xuất hiện tại đây khi bạn nhập liệu."}
                </p>
                <div className="pt-4 border-t border-gray-200 mt-4">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium text-on-surface-variant">Tổng chi phí</span>
                    <span className="text-xl font-bold text-primary">
                      {totalCost > 0 ? totalCost.toLocaleString('vi-VN') : '0'} đ
                    </span>
                  </div>
                  <div className="text-xs text-disabled text-right">
                    {fields.length} giai đoạn thanh toán
                  </div>
                </div>
              </div>

              {!isReadOnly && (
                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    onClick={handleSubmit(onSubmit, (errs) => {
                      console.error("Validation errors:", errs);
                      toastError("Vui lòng kiểm tra và điền đầy đủ các thông tin bắt buộc.");
                    })}
                    disabled={createCourse.isPending || updateCourse.isPending || (!isInstallmentsValid && fields.length > 0)}
                    className="w-full bg-gray-900 text-white py-3 rounded-xl font-semibold hover:bg-gray-800 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {(createCourse.isPending || updateCourse.isPending) && !isSavingDraft ? (
                      <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                    ) : (
                      <span>{course ? "Cập nhật" : "Lưu và gửi phê duyệt"}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onSaveDraft}
                    disabled={createCourse.isPending || updateCourse.isPending}
                    className="w-full bg-transparent text-on-surface border border-gray-200 py-3 rounded-xl font-semibold hover:bg-background transition-colors flex items-center justify-center gap-2"
                  >
                    {isSavingDraft ? (
                      <div className="animate-spin h-5 w-5 border-2 border-gray-400 border-t-transparent rounded-full"></div>
                    ) : (
                      <span>Lưu bản nháp</span>
                    )}
                  </button>
                </div>
              )}
            </div>

            {!isReadOnly && (
              <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="text-primary mt-0.5" size={20} />
                  <div>
                    <h4 className="text-sm text-blue-900 font-bold">Quy trình phê duyệt</h4>
                    <p className="text-xs text-blue-700 mt-1">Khóa học của bạn sẽ được bộ phận quản lý xem xét trong vòng 24 giờ làm việc trước khi được công khai.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </form>
    </Modal>
  );
}

