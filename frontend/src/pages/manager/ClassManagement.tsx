import { useState } from 'react';
import { Button } from '@/components/ui';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FilterBar } from '@/components/ui/FilterBar';
import { DataTable } from '@/components/ui/DataTable';
import { useBatches, useCancelBatchApproval, useDeleteBatchDraft, useCancelUpdateRequest } from '@/hooks/useBatch';
import { useCourses } from '@/hooks/useCourse';
import type { Batch } from '@/types/batch';
import { Plus, GraduationCap, Users, Lock } from 'lucide-react';
import ClassFormModal from './ClassFormModal';
import ClassLearnerModal from './ClassLearnerModal';
import ClassLockModal from './ClassLockModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { format } from 'date-fns';

// ============================================================
// CLASS STATUS MAPPINGS — domain-specific, not shared
// ============================================================

const BATCH_STATUS_COLORS: Record<string, string> = {
  DRAFTING: 'bg-gray-100 text-gray-700',
  PENDING_APPROVAL: 'bg-yellow-100 text-yellow-800',
  OPEN: 'bg-green-100 text-green-800',
  LOCKED: 'bg-blue-100 text-blue-800',
  DEACTIVATED: 'bg-gray-200 text-gray-600',
  REJECTED: 'bg-red-100 text-red-800',
};

const BATCH_STATUS_LABELS: Record<string, string> = {
  DRAFTING: 'Bản nháp',
  PENDING_APPROVAL: 'Chờ duyệt',
  OPEN: 'Đang mở',
  LOCKED: 'Đã chốt',
  DEACTIVATED: 'Đã đóng',
  REJECTED: 'Từ chối',
};

const BATCH_STATUS_OPTIONS = [
  { value: 'DRAFTING', label: 'Bản nháp' },
  { value: 'PENDING_APPROVAL', label: 'Chờ duyệt' },
  { value: 'OPEN', label: 'Đang mở' },
  { value: 'LOCKED', label: 'Đã chốt' },
  { value: 'DEACTIVATED', label: 'Đã đóng' },
  { value: 'REJECTED', label: 'Từ chối' },
];

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function ClassManagement() {
  // ─── State ────────────────────────────────────────────────────────
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLearnerOpen, setIsLearnerOpen] = useState(false);
  const [isLockOpen, setIsLockOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  
  const [confirm, setConfirm] = useState<{
    open: boolean;
    action: 'CANCEL_APPROVAL' | 'DELETE_DRAFT' | 'CANCEL_UPDATE' | null;
    batchId: number | null;
  }>({ open: false, action: null, batchId: null });

  // ─── Queries ──────────────────────────────────────────────────────
  const { data, isLoading } = useBatches({
    page,
    size: 6,
    search: search || undefined,
    status: status || undefined,
    editStatus: editStatus || undefined,
    courseId: courseFilter ? Number(courseFilter) : undefined,
  });

  const { data: coursesData } = useCourses({ page: 1, size: 100, status: 'PUBLISHED' });
  const courseOptions = (coursesData?.data || []).map(c => ({ value: String(c.courseId), label: c.name }));

  const cancelApproval = useCancelBatchApproval();
  const deleteDraft = useDeleteBatchDraft();
  const cancelUpdate = useCancelUpdateRequest();

  // ─── Handlers ─────────────────────────────────────────────────────
  const handleOpenForm = (batch?: Batch) => {
    setSelectedBatch(batch || null);
    setIsFormOpen(true);
  };

  const handleOpenLearner = (batch: Batch) => {
    setSelectedBatch(batch);
    setIsLearnerOpen(true);
  };

  const handleOpenLock = (batch: Batch) => {
    setSelectedBatch(batch);
    setIsLockOpen(true);
  };

  const closeConfirm = () => setConfirm({ open: false, action: null, batchId: null });

  const handleConfirmAction = async () => {
    if (!confirm.batchId || !confirm.action) return;
    
    try {
      if (confirm.action === 'CANCEL_APPROVAL') {
        await cancelApproval.mutateAsync(confirm.batchId);
      } else if (confirm.action === 'DELETE_DRAFT') {
        await deleteDraft.mutateAsync(confirm.batchId);
      } else if (confirm.action === 'CANCEL_UPDATE') {
        await cancelUpdate.mutateAsync(confirm.batchId);
      }
      closeConfirm();
    } catch (e) {
      // Errors handled by mutations
    }
  };

  // ─── Table Columns (reuses DataTable shared component) ───────────
  const columns = [
    {
      key: 'name',
      header: 'Tên lớp',
      render: (b: Batch) => (
        <div className="text-sm font-medium text-on-surface whitespace-nowrap">{b.name}</div>
      ),
    },
    {
      key: 'courseName',
      header: 'Khóa học',
      render: (b: Batch) => (
        <div className="text-sm text-on-surface-variant min-w-[200px] whitespace-normal break-words" title={b.courseName}>
          {b.courseName}
        </div>
      ),
    },
    {
      key: 'examLocationName',
      header: 'Sân thi',
      render: (b: Batch) => (
        <div className="text-sm text-on-surface-variant min-w-[200px] whitespace-normal break-words" title={b.examLocationName || 'Chưa xếp'}>
          {b.examLocationName || 'Chưa xếp'}
        </div>
      ),
    },
    {
      key: 'capacity',
      header: 'Sĩ số',
      render: (b: Batch) => {
        const pct = b.capacity > 0 ? (b.currentLearners / b.capacity) * 100 : 0;
        const isFull = b.currentLearners >= b.capacity && b.status === 'OPEN';
        const isNearFull = pct >= 90 && !isFull;
        return (
          <div className="flex items-center gap-1">
            <span className={`text-sm font-medium ${isFull ? 'text-red-600' : isNearFull ? 'text-amber-600' : 'text-on-surface'}`}>
              {b.currentLearners}/{b.capacity}
            </span>
            {isFull && <span className="text-xs text-red-600 whitespace-nowrap">(Đã đầy)</span>}
          </div>
        );
      },
    },
    {
      key: 'startDate',
      header: 'Ngày bắt đầu',
      render: (b: Batch) => (
        <span className="text-sm text-on-surface-variant whitespace-nowrap">
          {format(new Date(b.startDate), 'dd/MM/yyyy')}
        </span>
      ),
    },
    {
      key: 'endDate',
      header: 'Ngày kết thúc',
      render: (b: Batch) => (
        <span className="text-sm text-on-surface-variant whitespace-nowrap">
          {format(new Date(b.endDate), 'dd/MM/yyyy')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái chính',
      render: (b: Batch) => (
        <StatusBadge
          status={b.status}
          colorMap={BATCH_STATUS_COLORS}
          labelMap={BATCH_STATUS_LABELS}
        />
      ),
    },
    {
      key: 'editStatus',
      header: 'Trạng thái chỉnh sửa',
      render: (b: Batch) => (
        b.hasPendingUpdate ? (
          <span className="px-2 inline-flex items-center w-max whitespace-nowrap text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-700">
            Chờ duyệt cập nhật
          </span>
        ) : (
          <span className="text-disabled text-sm">-</span>
        )
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      className: 'whitespace-nowrap',
      render: (b: Batch) => (
        <div className="flex flex-row flex-nowrap items-center gap-2">
          {/* Metadata operations */}
          <div className="flex items-center gap-1.5">
            {b.status === 'PENDING_APPROVAL' && (
              <ActionBtn
                label="Hủy duyệt"
                color="orange"
                onClick={() => setConfirm({ open: true, action: 'CANCEL_APPROVAL', batchId: b.batchId })}
              />
            )}
            {(b.status === 'DRAFTING' || b.status === 'REJECTED') && (
              <ActionBtn
                label="Xóa"
                color="red"
                onClick={() => setConfirm({ open: true, action: 'DELETE_DRAFT', batchId: b.batchId })}
              />
            )}
            {b.status === 'OPEN' && b.hasPendingUpdate && (
              <ActionBtn
                label="Hủy YC"
                color="orange"
                onClick={() => setConfirm({ open: true, action: 'CANCEL_UPDATE', batchId: b.batchId })}
              />
            )}
            <ActionBtn
              label={['PENDING_APPROVAL', 'LOCKED', 'DEACTIVATED'].includes(b.status) || b.hasPendingUpdate ? 'Xem' : 'Sửa'}
              color="blue"
              onClick={() => handleOpenForm(b)}
            />
          </div>

          {/* Operational actions for OPEN classes */}
          {b.status === 'OPEN' && (
            <>
              <div className="w-px h-5 bg-gray-300 mx-0.5"></div>
              <div className="flex items-center gap-1.5">
                <ActionBtn
                  label="Học viên"
                  color="teal"
                  onClick={() => handleOpenLearner(b)}
                />
                <ActionBtn
                  label="Chốt lớp"
                  color="indigo"
                  onClick={() => handleOpenLock(b)}
                />
              </div>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <main className="w-full max-w-[1600px] mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-6 mb-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-on-surface">Quản lý lớp học</h1>
            <p className="text-sm text-on-surface-variant mt-1">Tạo, quản lý và theo dõi trạng thái các lớp học.</p>
          </div>
          <Button onClick={() => handleOpenForm()} leftIcon={<Plus size={18} />}>
            Tạo lớp mới
          </Button>
        </div>

        {/* Filters — uses shared FilterBar */}
        <FilterBar
          searchValue={search}
          onSearchChange={(v) => { setSearch(v); setPage(1); }}
          searchPlaceholder="Tìm kiếm lớp học..."
          filters={[
            {
              value: courseFilter,
              onChange: (v) => { setCourseFilter(v); setPage(1); },
              options: courseOptions,
              placeholder: 'Tất cả khóa học',
            },
            {
              value: status,
              onChange: (v) => { setStatus(v); setPage(1); },
              options: BATCH_STATUS_OPTIONS,
              placeholder: 'Trạng thái chính',
            },
            {
              value: editStatus,
              onChange: (v) => { setEditStatus(v); setPage(1); },
              options: [
                { value: 'NONE', label: 'Không có cập nhật' },
                { value: 'PENDING_UPDATE', label: 'Chờ duyệt cập nhật' },
              ],
              placeholder: 'Trạng thái chỉnh sửa',
            },
          ]}
        />
      </div>

      {/* Data Table — uses shared DataTable */}
      <DataTable<Batch>
        columns={columns}
        data={data?.data || []}
        isLoading={isLoading}
        page={page}
        totalPages={data?.totalPages || 0}
        totalElements={data?.totalElements || 0}
        pageSize={6}
        onPageChange={setPage}
        rowKey={(b) => b.batchId}
        emptyIcon={<GraduationCap className="text-disabled" size={32} />}
        emptyTitle="Chưa có lớp học nào"
        emptyDescription="Hiện tại chưa có dữ liệu lớp học. Hãy bắt đầu bằng cách tạo lớp mới."
        emptyAction={
          <Button onClick={() => handleOpenForm()} leftIcon={<Plus size={18} />}>
            Tạo lớp mới
          </Button>
        }
        entityLabel="lớp"
      />

      {/* Modals */}
      <ClassFormModal open={isFormOpen} onClose={() => { setIsFormOpen(false); setSelectedBatch(null); }} batch={selectedBatch} />
      {selectedBatch && (
        <ClassLearnerModal 
          open={isLearnerOpen} 
          onClose={() => { setIsLearnerOpen(false); setSelectedBatch(null); }} 
          batch={data?.data?.find(b => b.batchId === selectedBatch.batchId) || selectedBatch} 
        />
      )}
      {selectedBatch && <ClassLockModal open={isLockOpen} onClose={() => { setIsLockOpen(false); setSelectedBatch(null); }} batch={selectedBatch} />}
      {/* Confirm Dialog */}
      <ConfirmDialog
        open={confirm.open}
        onClose={closeConfirm}
        onConfirm={handleConfirmAction}
        title={
          confirm.action === 'CANCEL_APPROVAL' ? 'Hủy yêu cầu duyệt' :
          confirm.action === 'DELETE_DRAFT' ? 'Xóa bản nháp' :
          'Hủy yêu cầu cập nhật'
        }
        message={
          confirm.action === 'CANCEL_APPROVAL' ? 'Bạn có chắc chắn muốn hủy yêu cầu duyệt lớp này không? Lớp sẽ được chuyển về trạng thái Bản nháp.' :
          confirm.action === 'DELETE_DRAFT' ? 'Bạn có chắc chắn muốn xóa bản nháp này không? Thao tác này không thể hoàn tác.' :
          'Bạn có chắc chắn muốn hủy yêu cầu cập nhật thông tin lớp này không? Các thay đổi chưa được duyệt sẽ bị xóa.'
        }
        variant={confirm.action === 'DELETE_DRAFT' ? 'danger' : 'warning'}
        confirmLabel={confirm.action === 'DELETE_DRAFT' ? 'Xóa' : 'Đồng ý'}
        loading={cancelApproval.isPending || deleteDraft.isPending || cancelUpdate.isPending}
      />
    </main>
  );
}

// ─── Tiny action button helper ────────────────────────────────────
function ActionBtn({ label, color, onClick, disabled }: { label: string; color: string; onClick: () => void; disabled?: boolean }) {
  const colorClasses: Record<string, string> = {
    blue: 'text-blue-600 bg-blue-50 hover:bg-blue-100 border-blue-200',
    red: 'text-red-600 bg-red-50 hover:bg-red-100 border-red-200',
    orange: 'text-orange-600 bg-orange-50 hover:bg-orange-100 border-orange-200',
    teal: 'text-teal-600 bg-teal-50 hover:bg-teal-100 border-teal-200',
    indigo: 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border-indigo-200',
  };

  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      disabled={disabled}
      className={`px-2 py-1 text-xs rounded border transition-colors whitespace-nowrap disabled:opacity-50 ${colorClasses[color] || colorClasses.blue}`}
    >
      {label}
    </button>
  );
}
