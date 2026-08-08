// frontend/src/pages/owner/RulesConfig.tsx
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Search,
  BookMarked,
  Tag,
  AlignLeft,
  ShieldAlert,
} from 'lucide-react';
import {
  useRules,
  useCreateRule,
  useUpdateRule,
  useDeleteRule,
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
import type { Rule, RuleRequest } from '@/services/rule.service';

// ============================================================
// VALIDATION SCHEMA
// ============================================================

const ruleSchema = z.object({
  code: z.string().min(1, 'Mã luật không được để trống').max(50, 'Mã luật tối đa 50 ký tự'),
  title: z.string().min(1, 'Tiêu đề không được để trống').max(255, 'Tiêu đề tối đa 255 ký tự'),
  category: z.string().optional().or(z.literal('')),
  description: z.string().optional().or(z.literal('')),
});

type RuleFormValues = z.infer<typeof ruleSchema>;

// ============================================================
// TABLE COLUMNS
// ============================================================

function buildColumns(
  onView: (rule: Rule) => void,
  onEdit: (rule: Rule) => void,
  onDisable: (rule: Rule) => void
) {
  return [
    {
      key: 'code',
      header: 'Mã luật',
      render: (_: any, row: any) => {
        const rule = row as Rule;
        return (
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-primary bg-primary/8 px-2 py-1 rounded-lg">
            <ShieldAlert size={12} />
            {rule.code}
          </span>
        );
      },
    },
    {
      key: 'title',
      header: 'Tiêu đề',
      render: (_: any, row: any) => {
        const rule = row as Rule;
        return (
          <span className="font-medium text-on-surface line-clamp-2 max-w-xs">
            {rule.title}
          </span>
        );
      },
    },
    {
      key: 'category',
      header: 'Danh mục',
      render: (_: any, row: any) => {
        const rule = row as Rule;
        return rule.category ? (
          <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant bg-surface-variant px-2 py-1 rounded-full">
            <Tag size={11} />
            {rule.category}
          </span>
        ) : (
          <span className="text-xs text-on-surface-variant/40 italic">—</span>
        );
      },
    },
    {
      key: 'description',
      header: 'Mô tả',
      render: (_: any, row: any) => {
        const rule = row as Rule;
        return rule.description ? (
          <span className="text-sm text-on-surface-variant line-clamp-2 max-w-sm">
            {rule.description}
          </span>
        ) : (
          <span className="text-xs text-on-surface-variant/40 italic">—</span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      render: (_: any, row: any) => {
        const rule = row as Rule;
        return (
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="xs"
              onClick={() => onView(rule)}
              className="text-neutral-700 border-neutral-300 hover:bg-neutral-50"
            >
              Xem chi tiết
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={() => onEdit(rule)}
              className="text-primary border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              Chỉnh sửa
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={() => onDisable(rule)}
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

export default function RulesConfig() {
  const [searchInput, setSearchInput] = useState('');
  const { page, size, onPageChange, onSizeChange } = usePagination({ initialPage: 0, initialSize: 10 });

  const queryParams = { page: page + 1, size };
  const { data: rulesData, isLoading } = useRules(queryParams);

  const createMutation = useCreateRule();
  const updateMutation = useUpdateRule();
  const deleteMutation = useDeleteRule();

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedRule, setSelectedRule] = useState<Rule | null>(null);
  const [detailRule, setDetailRule] = useState<Rule | null>(null);
  const { confirmProps, confirm } = useConfirm();

  const {
    register,
    handleSubmit,
    reset: resetForm,
    formState: { errors },
  } = useForm<RuleFormValues>({
    resolver: zodResolver(ruleSchema),
    defaultValues: { code: '', title: '', category: '', description: '' },
  });

  const filteredRules = (rulesData?.data ?? []).filter((rule) => {
    const q = searchInput.toLowerCase();
    return (
      rule.code.toLowerCase().includes(q) ||
      rule.title.toLowerCase().includes(q) ||
      (rule.category ?? '').toLowerCase().includes(q)
    );
  });

  const handleOpenCreate = () => {
    setSelectedRule(null);
    resetForm({ code: '', title: '', category: '', description: '' });
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (rule: Rule) => {
    setSelectedRule(rule);
    resetForm({
      code: rule.code,
      title: rule.title,
      category: rule.category ?? '',
      description: rule.description ?? '',
    });
    setIsFormModalOpen(true);
  };

  const handleOpenDetail = (rule: Rule) => {
    setDetailRule(rule);
    setIsDetailModalOpen(true);
  };

  const handleDisable = (rule: Rule) => {
    confirm({
      title: 'Xác nhận vô hiệu hoá luật?',
      message: `Bạn có chắc muốn vô hiệu hoá luật "${rule.title}"? Luật sẽ bị xóa khỏi hệ thống và không thể khôi phục.`,
      variant: 'danger',
      confirmLabel: 'Vô hiệu hoá',
      cancelLabel: 'Hủy',
      onConfirm: async () => {
        await deleteMutation.mutateAsync(rule.systemRuleId);
      },
    });
  };

  const onSubmit = (values: RuleFormValues) => {
    const data: RuleRequest = {
      code: values.code,
      title: values.title,
      category: values.category || undefined,
      description: values.description || undefined,
    };

    if (selectedRule) {
      updateMutation.mutate(
        { id: selectedRule.systemRuleId, data },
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
            <h1 className="text-3xl font-extrabold text-on-surface tracking-tight">Cấu hình Luật lệ</h1>
            <p className="text-base text-on-surface-variant mt-1">
              Quản lý các quy định, điều khoản và luật nội bộ áp dụng trong hệ thống.
            </p>
          </div>
          <Button
            onClick={handleOpenCreate}
            leftIcon={<Plus size={18} />}
            size="lg"
            className="shadow-md hover:shadow transition-all"
          >
            Thêm luật mới
          </Button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col md:flex-row gap-3 bg-surface p-4 rounded-xl border border-outline-variant shadow-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60" size={18} />
            <input
              type="text"
              placeholder="Tìm kiếm theo mã, tiêu đề hoặc danh mục..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                onPageChange(0);
              }}
              className="w-full pl-10 pr-4 py-2 bg-surface-variant/30 hover:bg-surface-variant/50 focus:bg-surface border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-primary/5 border border-primary/20 rounded-xl">
            <BookMarked size={16} className="text-primary" />
            <span className="text-sm font-semibold text-primary">
              {rulesData?.totalElements ?? 0} luật
            </span>
          </div>
        </div>

        {/* Table Card */}
        <div className="bg-surface border border-outline-variant rounded-2xl shadow-md overflow-hidden flex flex-col">
          <div className="flex-1 overflow-x-auto">
            <Table
              columns={columns}
              data={filteredRules as unknown as Record<string, unknown>[]}
              loading={isLoading}
              emptyMessage="Chưa có luật nào. Hãy thêm luật đầu tiên."
              rowKey="systemRuleId"
            />
          </div>

          {(rulesData?.totalPages ?? 0) > 1 && (
            <div className="p-4 border-t border-outline-variant bg-surface-variant/10">
              <Pagination
                page={page}
                totalPages={rulesData!.totalPages}
                totalElements={rulesData!.totalElements}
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
        title="Chi tiết luật"
        size="lg"
      >
        {detailRule && (
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-surface-variant/30 rounded-xl p-3">
                <p className="text-xs font-medium text-on-surface-variant mb-1">Mã luật</p>
                <p className="font-mono font-bold text-primary">{detailRule.code}</p>
              </div>
              <div className="bg-surface-variant/30 rounded-xl p-3">
                <p className="text-xs font-medium text-on-surface-variant mb-1">Danh mục</p>
                <p className="font-medium text-on-surface">{detailRule.category || '—'}</p>
              </div>
            </div>
            <div className="bg-surface-variant/30 rounded-xl p-3">
              <p className="text-xs font-medium text-on-surface-variant mb-1">Tiêu đề</p>
              <p className="font-semibold text-on-surface text-base">{detailRule.title}</p>
            </div>
            {detailRule.description && (
              <div className="bg-surface-variant/30 rounded-xl p-3">
                <p className="text-xs font-medium text-on-surface-variant mb-2">Mô tả / Nội dung</p>
                <p className="text-sm text-on-surface leading-relaxed whitespace-pre-line">{detailRule.description}</p>
              </div>
            )}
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
        title={selectedRule ? 'Chỉnh sửa luật' : 'Thêm luật mới'}
        description={
          selectedRule
            ? 'Cập nhật thông tin luật lệ hiện có.'
            : 'Nhập thông tin để tạo một quy định mới trong hệ thống.'
        }
        size="lg"
        closeOnOverlayClick={!isPending}
        showCloseButton={!isPending}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Mã luật (Code)"
              placeholder="VD: RULE_001"
              leftElement={<span className="text-xs font-mono text-on-surface-variant">#</span>}
              error={errors.code?.message}
              required
              {...register('code')}
            />
            <Input
              label="Danh mục"
              placeholder="VD: An toàn giao thông"
              leftElement={<Tag size={15} />}
              error={errors.category?.message}
              {...register('category')}
            />
          </div>

          <Input
            label="Tiêu đề luật"
            placeholder="VD: Quy định về tốc độ trong khu dân cư"
            leftElement={<AlignLeft size={15} />}
            error={errors.title?.message}
            required
            {...register('title')}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-on-surface">
              Mô tả / Nội dung chi tiết
            </label>
            <textarea
              rows={5}
              placeholder="Nhập nội dung chi tiết của luật quy định..."
              className="w-full rounded-xl border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder:text-on-surface-variant/50 transition-colors resize-none"
              {...register('description')}
            />
            {errors.description && (
              <p className="text-xs text-error-500">{errors.description.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-outline-variant pt-4 mt-6">
            <Button variant="outline" type="button" onClick={() => setIsFormModalOpen(false)} disabled={isPending}>
              Hủy bỏ
            </Button>
            <Button type="submit" loading={isPending} disabled={isPending}>
              {selectedRule ? 'Lưu thay đổi' : 'Tạo mới'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog {...confirmProps} />
    </div>
  );
}
