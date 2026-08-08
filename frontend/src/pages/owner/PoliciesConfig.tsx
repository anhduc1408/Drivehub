// frontend/src/pages/owner/PoliciesConfig.tsx
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Search,
  FileText,
  Calendar,
  ScrollText,
} from 'lucide-react';
import {
  usePolicies,
  useCreatePolicy,
  useUpdatePolicy,
  useDeletePolicy,
  useConfirm,
  usePagination,
} from '@/hooks';
import {
  Table,
  Button,
  Input,
  Modal,
  ConfirmDialog,
  Pagination,
} from '@/components/ui';
import type { Policy, PolicyRequest } from '@/services/policy.service';

// ============================================================
// VALIDATION SCHEMA
// ============================================================

const policySchema = z.object({
  title: z.string().min(1, 'Tiêu đề không được để trống').max(255, 'Tiêu đề tối đa 255 ký tự'),
  content: z.string().min(1, 'Nội dung không được để trống'),
  effectiveDate: z.string().optional().or(z.literal('')),
});

type PolicyFormValues = z.infer<typeof policySchema>;

// ============================================================
// TABLE COLUMNS
// ============================================================

function buildColumns(
  onView: (policy: Policy) => void,
  onEdit: (policy: Policy) => void,
  onDisable: (policy: Policy) => void
) {
  return [
    {
      key: 'title',
      header: 'Tiêu đề chính sách',
      render: (_: any, row: any) => {
        const policy = row as Policy;
        return (
          <div className="flex items-start gap-2 max-w-xs">
            <ScrollText size={15} className="text-primary shrink-0 mt-0.5" />
            <span className="font-semibold text-on-surface line-clamp-2">{policy.title}</span>
          </div>
        );
      },
    },
    {
      key: 'content',
      header: 'Nội dung (tóm tắt)',
      render: (_: any, row: any) => {
        const policy = row as Policy;
        return (
          <span className="text-sm text-on-surface-variant line-clamp-2 max-w-sm">
            {policy.content}
          </span>
        );
      },
    },
    {
      key: 'effectiveDate',
      header: 'Ngày hiệu lực',
      render: (_: any, row: any) => {
        const policy = row as Policy;
        if (!policy.effectiveDate) {
          return <span className="text-xs text-on-surface-variant/40 italic">—</span>;
        }
        const formatted = new Date(policy.effectiveDate).toLocaleDateString('vi-VN', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        });
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface-variant bg-surface-variant px-2 py-1 rounded-lg">
            <Calendar size={12} />
            {formatted}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      render: (_: any, row: any) => {
        const policy = row as Policy;
        return (
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="xs"
              onClick={() => onView(policy)}
              className="text-neutral-700 border-neutral-300 hover:bg-neutral-50"
            >
              Xem chi tiết
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={() => onEdit(policy)}
              className="text-primary border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              Chỉnh sửa
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={() => onDisable(policy)}
              className="text-error-600 border-error-200 hover:bg-error-50 hover:text-error-700"
            >
              Vô hiệu hoá
            </Button>
          </div>
        );
      },
    },
  ];
}

// ============================================================
// MAIN PAGE
// ============================================================

export default function PoliciesConfig() {
  const [searchInput, setSearchInput] = useState('');
  const { page, size, onPageChange, onSizeChange } = usePagination({ initialPage: 0, initialSize: 10 });

  const queryParams = { page: page + 1, size };
  const { data: policiesData, isLoading } = usePolicies(queryParams);

  const createMutation = useCreatePolicy();
  const updateMutation = useUpdatePolicy();
  const deleteMutation = useDeletePolicy();

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);
  const [detailPolicy, setDetailPolicy] = useState<Policy | null>(null);
  const { confirmProps, confirm } = useConfirm();

  const {
    register,
    handleSubmit,
    reset: resetForm,
    formState: { errors },
  } = useForm<PolicyFormValues>({
    resolver: zodResolver(policySchema),
    defaultValues: { title: '', content: '', effectiveDate: '' },
  });

  const filteredPolicies = (policiesData?.data ?? []).filter((policy) => {
    const q = searchInput.toLowerCase();
    return policy.title.toLowerCase().includes(q) || policy.content.toLowerCase().includes(q);
  });

  const handleOpenCreate = () => {
    setSelectedPolicy(null);
    resetForm({ title: '', content: '', effectiveDate: '' });
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (policy: Policy) => {
    setSelectedPolicy(policy);
    resetForm({
      title: policy.title,
      content: policy.content,
      effectiveDate: policy.effectiveDate ? policy.effectiveDate.split('T')[0] : '',
    });
    setIsFormModalOpen(true);
  };

  const handleOpenDetail = (policy: Policy) => {
    setDetailPolicy(policy);
    setIsDetailModalOpen(true);
  };

  const handleDisable = (policy: Policy) => {
    confirm({
      title: 'Xác nhận vô hiệu hoá chính sách?',
      message: `Bạn có chắc muốn vô hiệu hoá chính sách "${policy.title}"? Chính sách sẽ bị xóa khỏi hệ thống và không thể khôi phục.`,
      variant: 'danger',
      confirmLabel: 'Vô hiệu hoá',
      cancelLabel: 'Hủy',
      onConfirm: async () => {
        await deleteMutation.mutateAsync(policy.id);
      },
    });
  };

  const onSubmit = (values: PolicyFormValues) => {
    const data: PolicyRequest = {
      title: values.title,
      content: values.content,
      effectiveDate: values.effectiveDate || undefined,
    };

    if (selectedPolicy) {
      updateMutation.mutate(
        { id: selectedPolicy.id, data },
        { onSuccess: () => setIsFormModalOpen(false) }
      );
    } else {
      createMutation.mutate(data, {
        onSuccess: () => setIsFormModalOpen(false),
      });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  const columns = buildColumns(handleOpenDetail, handleOpenEdit, handleDisable);

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8">
      <div className="max-w-[1440px] mx-auto space-y-6">

        {/* Page Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-outline-variant pb-5">
          <div>
            <h1 className="text-3xl font-extrabold text-on-surface tracking-tight">Cấu hình Chính sách</h1>
            <p className="text-base text-on-surface-variant mt-1">
              Quản lý các chính sách, điều khoản và cam kết của trung tâm đào tạo lái xe.
            </p>
          </div>
          <Button
            onClick={handleOpenCreate}
            leftIcon={<Plus size={18} />}
            size="lg"
            className="shadow-md hover:shadow transition-all"
          >
            Thêm chính sách mới
          </Button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col md:flex-row gap-3 bg-surface p-4 rounded-xl border border-outline-variant shadow-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60" size={18} />
            <input
              type="text"
              placeholder="Tìm kiếm theo tiêu đề hoặc nội dung..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                onPageChange(0);
              }}
              className="w-full pl-10 pr-4 py-2 bg-surface-variant/30 hover:bg-surface-variant/50 focus:bg-surface border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-100 rounded-xl">
            <FileText size={16} className="text-primary" />
            <span className="text-sm font-semibold text-blue-700">
              {policiesData?.totalElements ?? 0} chính sách
            </span>
          </div>
        </div>

        {/* Table Card */}
        <div className="bg-surface border border-outline-variant rounded-2xl shadow-md overflow-hidden flex flex-col">
          <div className="flex-1 overflow-x-auto">
            <Table
              columns={columns}
              data={filteredPolicies as unknown as Record<string, unknown>[]}
              loading={isLoading}
              emptyMessage="Chưa có chính sách nào. Hãy thêm chính sách đầu tiên."
              rowKey="id"
            />
          </div>

          {(policiesData?.totalPages ?? 0) > 1 && (
            <div className="p-4 border-t border-outline-variant bg-surface-variant/10">
              <Pagination
                page={page}
                totalPages={policiesData!.totalPages}
                totalElements={policiesData!.totalElements}
                size={size}
                onPageChange={onPageChange}
                onSizeChange={onSizeChange}
              />
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      <Modal
        open={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title="Chi tiết chính sách"
        size="xl"
      >
        {detailPolicy && (
          <div className="space-y-4 pt-2">
            <div className="bg-surface-variant/30 rounded-xl p-3">
              <p className="text-xs font-medium text-on-surface-variant mb-1">Tiêu đề</p>
              <p className="font-bold text-on-surface text-base">{detailPolicy.title}</p>
            </div>
            {detailPolicy.effectiveDate && (
              <div className="bg-surface-variant/30 rounded-xl p-3">
                <p className="text-xs font-medium text-on-surface-variant mb-1">Ngày hiệu lực</p>
                <p className="font-medium text-on-surface">
                  {new Date(detailPolicy.effectiveDate).toLocaleDateString('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })}
                </p>
              </div>
            )}
            <div className="bg-surface-variant/30 rounded-xl p-4">
              <p className="text-xs font-medium text-on-surface-variant mb-2">Nội dung chính sách</p>
              <p className="text-sm text-on-surface leading-relaxed whitespace-pre-line">
                {detailPolicy.content}
              </p>
            </div>
            <div className="flex justify-end pt-2">
              <Button variant="outline" onClick={() => setIsDetailModalOpen(false)}>
                Đóng
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Modal */}
      <Modal
        open={isFormModalOpen}
        onClose={() => !isPending && setIsFormModalOpen(false)}
        title={selectedPolicy ? 'Chỉnh sửa chính sách' : 'Thêm chính sách mới'}
        description={
          selectedPolicy
            ? 'Cập nhật thông tin chính sách hiện có.'
            : 'Nhập thông tin để tạo chính sách mới.'
        }
        size="xl"
        closeOnOverlayClick={!isPending}
        showCloseButton={!isPending}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Input
                label="Tiêu đề chính sách"
                placeholder="VD: Chính sách hoàn trả học phí"
                leftElement={<FileText size={15} />}
                error={errors.title?.message}
                required
                {...register('title')}
              />
            </div>
            <div>
              <Input
                label="Ngày hiệu lực"
                type="date"
                leftElement={<Calendar size={15} />}
                error={errors.effectiveDate?.message}
                {...register('effectiveDate')}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-on-surface">
              Nội dung chính sách <span className="text-error-500">*</span>
            </label>
            <textarea
              rows={8}
              placeholder="Nhập nội dung đầy đủ của chính sách..."
              className={`w-full rounded-xl border bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder:text-on-surface-variant/50 transition-colors resize-none ${
                errors.content ? 'border-error-500' : 'border-outline-variant'
              }`}
              {...register('content')}
            />
            {errors.content && (
              <p className="text-xs text-error-500">{errors.content.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-outline-variant pt-4 mt-6">
            <Button variant="outline" type="button" onClick={() => setIsFormModalOpen(false)} disabled={isPending}>
              Hủy bỏ
            </Button>
            <Button type="submit" loading={isPending} disabled={isPending}>
              {selectedPolicy ? 'Lưu thay đổi' : 'Tạo mới'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog {...confirmProps} />
    </div>
  );
}
