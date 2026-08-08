// frontend/src/pages/manager/SalaryPolicyManagement.tsx
import React, { useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  DollarSign,
  Calendar,
  BookOpen,
  Plus,
  Loader2,
  ChevronDown,
  ChevronUp,
  Trash2,
  TrendingUp,
  Award,
  Users,
  Search,
  Info,
  Save,
  Car,
  Building2,
  History,
} from 'lucide-react';
import {
  useSalaryPolicies,
  useConfigureSalaryPolicy,
  useDeleteSalaryPolicy,
  useLatestSalaryPolicy,
  useConfirm,
  usePagination,
} from '@/hooks';
import { Button, Modal, ConfirmDialog, Pagination as UIPagination } from '@/components/ui';
import { useQuery } from '@tanstack/react-query';
import { courseService } from '@/services/course.service';

// ============================================================
// HELPERS
// ============================================================

const formatCurrency = (value: number | null | undefined) => {
  if (value == null) return '—';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
};

const formatDate = (dateString: string | null | undefined) => {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
};

const getTodayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ============================================================
// VALIDATION SCHEMA
// ============================================================

const salaryPolicySchema = z.object({
  courseId: z.number().positive('Vui lòng chọn khóa học'),
  baseSlotRate: z.number({ required_error: 'Bắt buộc' }).min(0, 'Phải >= 0'),
  privateVehicleSlotRate: z.number({ required_error: 'Bắt buộc' }).min(0, 'Phải >= 0'),
  datCompletionBonus: z.number({ required_error: 'Bắt buộc' }).min(0, 'Phải >= 0'),
  privateVehicleDatBonus: z.number({ required_error: 'Bắt buộc' }).min(0, 'Phải >= 0'),
  commissionAmount: z.number({ required_error: 'Bắt buộc' }).min(0, 'Phải >= 0'),
  effectiveFrom: z
    .string()
    .min(1, 'Bắt buộc')
    .refine((v) => !isNaN(new Date(v).getTime()), 'Ngày không hợp lệ'),
});
type SalaryPolicyFormValues = z.infer<typeof salaryPolicySchema>;

// ============================================================
// CURRENT POLICY PREVIEW CARD (inside modal)
// ============================================================

function CurrentPolicyCard({ courseId }: { courseId: number | null }) {
  const { data: policy, isLoading } = useLatestSalaryPolicy(courseId);
  if (!courseId) return null;
  if (isLoading)
    return (
      <div className="flex items-center gap-2 text-on-surface-variant text-sm py-3">
        <Loader2 size={16} className="animate-spin" /> Đang tải cấu hình hiện tại...
      </div>
    );
  if (!policy) return null;

  return (
    <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-2">
      <div className="flex items-center gap-2 text-primary font-semibold text-sm">
        <Info size={15} /> Cấu hình hiện tại — {policy.courseName}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
        <div>
          <span className="text-on-surface-variant">L/giờ Xe TT: </span>
          <span className="font-semibold text-primary">{formatCurrency(policy.baseSlotRate)}</span>
        </div>
        <div>
          <span className="text-on-surface-variant">L/giờ Xe CN: </span>
          <span className="font-semibold text-secondary">{formatCurrency(policy.privateVehicleSlotRate)}</span>
        </div>
        <div>
          <span className="text-on-surface-variant">DAT Xe TT: </span>
          <span className="font-semibold text-warning-700">{formatCurrency(policy.datCompletionBonus)}</span>
        </div>
        <div>
          <span className="text-on-surface-variant">DAT Xe CN: </span>
          <span className="font-semibold text-orange-600">{formatCurrency(policy.privateVehicleDatBonus)}</span>
        </div>
        <div>
          <span className="text-on-surface-variant">Hoa hồng: </span>
          <span className="font-semibold">{formatCurrency(policy.commissionAmount)}</span>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function SalaryPolicyManagement() {
  const [modalOpen, setModalOpen] = useState(false);
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const [filterCourseId, setFilterCourseId] = useState<number | null>(null);
  const [searchInput, setSearchInput] = useState('');

  const { page, size, onPageChange, onSizeChange } = usePagination({ initialPage: 0, initialSize: 10 });
  const { confirmProps, confirm } = useConfirm();

  // Courses
  const { data: coursesData } = useQuery({
    queryKey: ['coursesForSalary'],
    queryFn: () => courseService.getCourses({ page: 1, size: 100, status: 'PUBLISHED' }),
  });
  const courses = coursesData?.data ?? [];

  // Policies
  const { data: policiesData, isLoading } = useSalaryPolicies({
    courseId: filterCourseId ?? undefined,
    page: page + 1,
    size,
  });

  const configureMutation = useConfigureSalaryPolicy();
  const deleteMutation = useDeleteSalaryPolicy();

  // Form
  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
  } = useForm<SalaryPolicyFormValues>({
    resolver: zodResolver(salaryPolicySchema),
    defaultValues: {
      courseId: 0,
      baseSlotRate: 0,
      privateVehicleSlotRate: 0,
      datCompletionBonus: 0,
      privateVehicleDatBonus: 0,
      commissionAmount: 0,
      effectiveFrom: getTodayString(),
    },
  });
  const selectedCourseId = watch('courseId');

  const handleOpenModal = () => {
    reset({
      courseId: 0,
      baseSlotRate: 0,
      privateVehicleSlotRate: 0,
      datCompletionBonus: 0,
      privateVehicleDatBonus: 0,
      commissionAmount: 0,
      effectiveFrom: getTodayString(),
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: SalaryPolicyFormValues) => {
    await configureMutation.mutateAsync({
      courseId: values.courseId,
      baseSlotRate: values.baseSlotRate,
      privateVehicleSlotRate: values.privateVehicleSlotRate,
      datCompletionBonus: values.datCompletionBonus,
      privateVehicleDatBonus: values.privateVehicleDatBonus,
      commissionAmount: values.commissionAmount,
      effectiveFrom: values.effectiveFrom,
    });
    setModalOpen(false);
  };

  const handleDelete = (id: number, courseName: string) => {
    confirm({
      title: 'Xóa cấu hình lương?',
      message: `Bạn có chắc muốn xóa cấu hình lương cho "${courseName}"? Hành động này không thể hoàn tác.`,
      variant: 'danger',
      confirmLabel: 'Xóa',
      cancelLabel: 'Hủy',
      onConfirm: async () => {
        await deleteMutation.mutateAsync(id);
      },
    });
  };

  // Filtered list
  const filteredPolicies = useMemo(() => {
    const data = policiesData?.data ?? [];
    if (!searchInput.trim()) return data;
    return data.filter((p) => p.courseName?.toLowerCase().includes(searchInput.toLowerCase()));
  }, [policiesData, searchInput]);

  // Stats
  const stats = useMemo(() => {
    const data = policiesData?.data ?? [];
    const withDat = data.filter(p => (p.datCompletionBonus ?? 0) > 0 || (p.privateVehicleDatBonus ?? 0) > 0);
    return {
      total: policiesData?.totalElements ?? 0,
      withDat: withDat.length,
    };
  }, [policiesData]);

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-on-surface">Cấu hình Chính sách Lương</h1>
          <p className="text-sm text-on-surface-variant">
            Thiết lập lương theo giờ, thưởng DAT Road (phân biệt Xe Trung tâm / Xe Cá nhân) và hoa hồng tuyển sinh cho từng khóa học.
          </p>
        </div>
        <Button onClick={handleOpenModal} className="flex items-center gap-2 self-start md:self-auto">
          <Plus size={16} /> Cấu hình mới
        </Button>
      </header>

      {/* Stats */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant p-5 rounded-xl flex items-center gap-4 shadow-md hover:shadow transition-shadow">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <DollarSign size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-on-surface-variant">Tổng cấu hình lương</p>
            <p className="text-xl font-bold text-on-surface">{stats.total} khóa học</p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant p-5 rounded-xl flex items-center gap-4 shadow-md hover:shadow transition-shadow">
          <div className="w-12 h-12 rounded-full bg-warning-50 flex items-center justify-center text-warning-700">
            <Award size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-on-surface-variant">Khóa có cấu hình thưởng DAT</p>
            <p className="text-xl font-bold text-warning-700">{stats.withDat} khóa học</p>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 p-5 rounded-xl flex items-start gap-3">
          <Info size={18} className="text-blue-600 shrink-0 mt-0.5" />
          <div className="text-xs text-blue-800">
            <p className="font-semibold mb-0.5">Thưởng DAT Road</p>
            <p className="text-blue-700 leading-relaxed">
              Tính riêng cho <strong>Xe Trung tâm</strong> và <strong>Xe Cá nhân</strong>.
              Hệ thống tự xác định khi Manager duyệt DAT.
            </p>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm kiếm theo tên khóa học..."
            className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl pl-9 pr-4 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          />
        </div>
        <div className="w-full md:w-64">
          <select
            value={filterCourseId ?? ''}
            onChange={(e) => {
              setFilterCourseId(e.target.value ? Number(e.target.value) : null);
              onPageChange(0);
            }}
            className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          >
            <option value="">Tất cả khóa học</option>
            {courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="text-xs font-medium text-on-surface-variant self-center whitespace-nowrap">
          {filteredPolicies.length} / {policiesData?.totalElements ?? 0} kết quả
        </div>
      </section>

      {/* Table */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="animate-spin text-primary" size={32} />
          <p className="text-sm text-on-surface-variant">Đang tải danh sách cấu hình lương...</p>
        </div>
      ) : filteredPolicies.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-outline-variant rounded-xl bg-surface-container-lowest">
          <DollarSign size={48} className="mx-auto text-on-surface-variant mb-3 opacity-40" />
          <h3 className="text-base font-semibold text-on-surface">Chưa có cấu hình lương nào</h3>
          <p className="text-sm text-on-surface-variant mt-1 max-w-sm mx-auto">
            Nhấn "Cấu hình mới" để thiết lập chính sách lương cho khóa học.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="w-full overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest shadow-md">
            <table className="w-full min-w-full text-sm text-left border-collapse">
              <thead className="bg-surface-variant border-b border-outline-variant">
                <tr>
                  <th className="w-8 px-4 py-3" />
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant">Khóa học</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">
                    <div className="flex items-center gap-1"><Building2 size={12} /> L/giờ Xe TT</div>
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">
                    <div className="flex items-center gap-1"><Car size={12} /> L/giờ Xe CN</div>
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-warning-700 whitespace-nowrap">
                    <div className="flex items-center gap-1"><Building2 size={12} /> DAT Xe TT</div>
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-orange-600 whitespace-nowrap">
                    <div className="flex items-center gap-1"><Car size={12} /> DAT Xe CN</div>
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Hoa hồng</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Hiệu lực</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-on-surface-variant">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredPolicies.map((policy) => {
                  const isExpanded = expandedRow === policy.id;
                  const isEffective = policy.effectiveFrom
                    ? new Date(policy.effectiveFrom) <= new Date()
                    : false;

                  return (
                    <React.Fragment key={policy.id}>
                      <tr
                        onClick={() => setExpandedRow(isExpanded ? null : (policy.id ?? null))}
                        className="hover:bg-surface-container-low transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3 text-center text-on-surface-variant">
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                              <BookOpen size={14} />
                            </div>
                            <span className="font-semibold text-on-surface line-clamp-1">{policy.courseName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap">
                          {formatCurrency(policy.baseSlotRate)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-secondary whitespace-nowrap">
                          {formatCurrency(policy.privateVehicleSlotRate)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-100 text-warning-800 font-semibold text-xs border border-warning-200">
                            <Building2 size={11} /> {formatCurrency(policy.datCompletionBonus)}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 font-semibold text-xs border border-orange-200">
                            <Car size={11} /> {formatCurrency(policy.privateVehicleDatBonus)}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-on-surface whitespace-nowrap">
                          {formatCurrency(policy.commissionAmount)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Calendar size={13} className="text-on-surface-variant shrink-0" />
                            <span className="text-sm text-on-surface">{formatDate(policy.effectiveFrom)}</span>
                            {isEffective && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-success-50 text-success-700 text-[10px] font-semibold border border-success-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-success-500" /> Hiệu lực
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (policy.id) handleDelete(policy.id, policy.courseName);
                              }}
                              className="p-1.5 rounded-xl text-error hover:bg-error-50 transition-colors"
                              title="Xóa cấu hình lương"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr>
                          <td colSpan={9} className="px-6 py-4 bg-surface-container-lowest border-b border-outline-variant">
                            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-6 animate-in slide-in-from-top-2 duration-200">
                              {/* Lương theo giờ */}
                              <div className="space-y-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                                  <TrendingUp size={14} /> Lương theo giờ
                                </h4>
                                <div className="space-y-1 text-xs text-on-surface">
                                  <p>
                                    <span className="text-on-surface-variant flex items-center gap-1"><Building2 size={11} /> Xe Trung tâm:</span>
                                    <span className="font-semibold text-primary ml-1">{formatCurrency(policy.baseSlotRate)}</span>
                                  </p>
                                  <p>
                                    <span className="text-on-surface-variant flex items-center gap-1"><Car size={11} /> Xe Cá nhân:</span>
                                    <span className="font-semibold text-secondary ml-1">{formatCurrency(policy.privateVehicleSlotRate)}</span>
                                  </p>
                                </div>
                              </div>

                              {/* Thưởng DAT */}
                              <div className="space-y-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-warning-700 flex items-center gap-1.5">
                                  <Award size={14} /> Thưởng DAT Road / học viên
                                </h4>
                                <div className="space-y-1 text-xs">
                                  <div className="flex items-center justify-between bg-warning-50 border border-warning-200 rounded-lg px-3 py-1.5">
                                    <span className="flex items-center gap-1 text-on-surface-variant"><Building2 size={11} /> Xe Trung tâm</span>
                                    <span className="font-bold text-warning-700">{formatCurrency(policy.datCompletionBonus)}</span>
                                  </div>
                                  <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-lg px-3 py-1.5">
                                    <span className="flex items-center gap-1 text-on-surface-variant"><Car size={11} /> Xe Cá nhân</span>
                                    <span className="font-bold text-orange-700">{formatCurrency(policy.privateVehicleDatBonus)}</span>
                                  </div>
                                </div>
                              </div>

                              {/* Audit */}
                              <div className="space-y-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                                  <History size={14} /> Chi tiết khác
                                </h4>
                                <div className="space-y-1 text-xs text-on-surface">
                                  <p><span className="text-on-surface-variant">Hoa hồng: </span><span className="font-semibold">{formatCurrency(policy.commissionAmount)}</span></p>
                                  <p><span className="text-on-surface-variant">Hiệu lực từ: </span><span className="font-semibold">{formatDate(policy.effectiveFrom)}</span></p>
                                  <p><span className="text-on-surface-variant">Tạo bởi: </span><span className="font-semibold">{policy.createdBy ?? '—'}</span></p>
                                  <p><span className="text-on-surface-variant">Ngày tạo: </span><span className="font-semibold">{policy.createdAt ? new Date(policy.createdAt).toLocaleString('vi-VN') : '—'}</span></p>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {policiesData && policiesData.totalPages > 1 && (
            <UIPagination
              page={page}
              totalPages={policiesData.totalPages}
              totalElements={policiesData.totalElements}
              size={size}
              onPageChange={onPageChange}
              onSizeChange={onSizeChange}
            />
          )}
        </div>
      )}

      {/* ================================================================
          MODAL – CẤU HÌNH LƯƠNG
      ================================================================ */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        size="lg"
        title="Cấu hình Chính sách Lương"
        description="Thiết lập đầy đủ mức lương theo giờ, thưởng DAT Road (riêng cho từng loại xe) và hoa hồng tuyển sinh."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Khóa học */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-on-surface">
              Khóa học <span className="text-error">*</span>
            </label>
            <Controller
              name="courseId"
              control={control}
              render={({ field }) => (
                <select
                  {...field}
                  onChange={(e) => field.onChange(Number(e.target.value))}
                  className={`w-full bg-surface-container-lowest border rounded-xl px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary transition-all ${
                    errors.courseId ? 'border-error-500' : 'border-outline-variant'
                  }`}
                >
                  <option value={0}>— Chọn khóa học —</option>
                  {courses.map((c) => (
                    <option key={c.courseId} value={c.courseId}>{c.name}</option>
                  ))}
                </select>
              )}
            />
            {errors.courseId && <p className="text-xs text-error-500">{errors.courseId.message}</p>}
          </div>

          {/* Preview cấu hình cũ */}
          <CurrentPolicyCard courseId={selectedCourseId > 0 ? selectedCourseId : null} />

          {/* Lương theo giờ */}
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-on-surface flex items-center gap-2">
              <TrendingUp size={15} className="text-primary" /> Lương theo giờ
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
                  <Building2 size={12} className="text-primary" /> Xe Trung tâm (VND) <span className="text-error">*</span>
                </label>
                <input
                  type="number" min={0} step={1000} placeholder="VD: 150.000"
                  {...register('baseSlotRate', { valueAsNumber: true })}
                  className={`w-full bg-surface-container-lowest border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all ${
                    errors.baseSlotRate ? 'border-error-500' : 'border-outline-variant'
                  }`}
                />
                {errors.baseSlotRate && <p className="text-xs text-error-500">{errors.baseSlotRate.message}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
                  <Car size={12} className="text-secondary" /> Xe Cá nhân (VND) <span className="text-error">*</span>
                </label>
                <input
                  type="number" min={0} step={1000} placeholder="VD: 120.000"
                  {...register('privateVehicleSlotRate', { valueAsNumber: true })}
                  className={`w-full bg-surface-container-lowest border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all ${
                    errors.privateVehicleSlotRate ? 'border-error-500' : 'border-outline-variant'
                  }`}
                />
                {errors.privateVehicleSlotRate && <p className="text-xs text-error-500">{errors.privateVehicleSlotRate.message}</p>}
              </div>
            </div>
          </div>

          {/* Thưởng DAT Road */}
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-on-surface flex items-center gap-2">
              <Award size={15} className="text-warning-700" /> Thưởng DAT Road (VND / học viên hoàn thành)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
                  <Building2 size={12} className="text-warning-600" /> Khi học viên dùng Xe Trung tâm <span className="text-error">*</span>
                </label>
                <input
                  id="dat-center-bonus"
                  type="number" min={0} step={1000} placeholder="VD: 200.000"
                  {...register('datCompletionBonus', { valueAsNumber: true })}
                  className={`w-full bg-surface-container-lowest border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-warning-500 transition-all ${
                    errors.datCompletionBonus ? 'border-error-500' : 'border-outline-variant'
                  }`}
                />
                {errors.datCompletionBonus && <p className="text-xs text-error-500">{errors.datCompletionBonus.message}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
                  <Car size={12} className="text-orange-600" /> Khi học viên dùng Xe Cá nhân <span className="text-error">*</span>
                </label>
                <input
                  id="dat-private-bonus"
                  type="number" min={0} step={1000} placeholder="VD: 300.000"
                  {...register('privateVehicleDatBonus', { valueAsNumber: true })}
                  className={`w-full bg-surface-container-lowest border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all ${
                    errors.privateVehicleDatBonus ? 'border-error-500' : 'border-outline-variant'
                  }`}
                />
                {errors.privateVehicleDatBonus && <p className="text-xs text-error-500">{errors.privateVehicleDatBonus.message}</p>}
              </div>
            </div>
            <p className="text-[11px] text-on-surface-variant">
              Hệ thống tự xác định học viên dùng xe gì dựa trên lịch sử booking và áp đúng mức thưởng.
            </p>
          </div>

          {/* Hoa hồng & Ngày hiệu lực */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-on-surface flex items-center gap-1.5">
                <Users size={14} className="text-warning-700" /> Hoa hồng tuyển sinh (VND) <span className="text-error">*</span>
              </label>
              <input
                type="number" min={0} step={1000} placeholder="VD: 200.000"
                {...register('commissionAmount', { valueAsNumber: true })}
                className={`w-full bg-surface-container-lowest border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all ${
                  errors.commissionAmount ? 'border-error-500' : 'border-outline-variant'
                }`}
              />
              {errors.commissionAmount && <p className="text-xs text-error-500">{errors.commissionAmount.message}</p>}
              <p className="text-[11px] text-on-surface-variant">Trả cho nhân viên Sale khi tuyển được học viên</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-on-surface flex items-center gap-1.5">
                <Calendar size={14} className="text-primary" /> Ngày có hiệu lực <span className="text-error">*</span>
              </label>
              <input
                type="date"
                {...register('effectiveFrom')}
                className={`w-full bg-surface-container-lowest border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all ${
                  errors.effectiveFrom ? 'border-error-500' : 'border-outline-variant'
                }`}
              />
              {errors.effectiveFrom && <p className="text-xs text-error-500">{errors.effectiveFrom.message}</p>}
            </div>
          </div>

          {/* Note */}
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3 flex items-start gap-2.5">
            <Info size={16} className="text-primary shrink-0 mt-0.5" />
            <div className="text-xs text-on-surface-variant space-y-0.5">
              <p className="font-semibold text-on-surface">Lưu ý</p>
              <p>• Mỗi lần cấu hình sẽ tạo một bản ghi mới — hệ thống dùng bản có ngày hiệu lực gần nhất.</p>
              <p>• Tất cả giá trị phải lớn hơn hoặc bằng 0.</p>
              <p>• Thưởng DAT được tính tự động khi Manager duyệt yêu cầu hoàn thành DAT của giảng viên.</p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)} disabled={configureMutation.isPending}>
              Hủy
            </Button>
            <Button type="submit" className="flex items-center gap-2" loading={configureMutation.isPending}>
              <Save size={16} /> Lưu cấu hình
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog {...confirmProps} />
    </div>
  );
}
