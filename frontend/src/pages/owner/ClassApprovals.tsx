import { useState } from 'react';
import { useBatchPendingApprovals, useReviewBatch, useBatch } from '@/hooks/useBatch';
import { Button, Modal } from '@/components/ui';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Batch } from '@/types/batch';
import { ChevronLeft, ChevronRight, BookOpen, ArrowRight, Calendar, Users, MapPin, AlignLeft, User, Clock, FileText } from 'lucide-react';
import { format } from 'date-fns';

// ============================================================
// CLASS APPROVALS PAGE — Owner reviews Batch creation & metadata
// update requests. Mirrors CourseApprovals layout but with
// Batch-specific logic: Branch A (CREATE), Branch B (UPDATE_METADATA)
// ============================================================

type RequestType = 'CREATE_CLASS' | 'UPDATE_METADATA';

// ─── Diff UI for metadata update (BR-8) ────────────────────────────
function DiffField({ label, oldVal, newVal, icon: Icon }: { label: string; oldVal: string; newVal: string; icon?: any }) {
  const changed = oldVal !== newVal;
  return (
    <div className={`flex gap-3 items-start p-3 rounded-xl border transition-all duration-200 group ${changed ? 'bg-orange-50/30 border-orange-100 hover:bg-orange-50 hover:border-orange-200' : 'bg-gray-50/50 border-gray-100 hover:bg-white hover:shadow-sm'}`}>
      {Icon && (
        <div className={`mt-0.5 p-2 bg-white rounded-lg shadow-sm border transition-colors ${changed ? 'text-orange-500 border-orange-100 group-hover:bg-orange-100' : 'text-gray-500 border-gray-100 group-hover:bg-blue-50 group-hover:text-primary group-hover:border-blue-100'}`}>
          <Icon size={16} />
        </div>
      )}
      <div className="flex-1">
        <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">{label}</span>
        <div className="flex items-center gap-3 mt-1 flex-wrap">
          <span className={`text-sm ${changed ? 'line-through text-gray-400 bg-gray-100 px-2 py-0.5 rounded' : 'text-gray-900 font-medium'}`}>
            {oldVal || '—'}
          </span>
          {changed && (
            <>
              <ArrowRight size={14} className="text-gray-400 flex-shrink-0" />
              <span className="text-sm text-green-700 bg-green-50 px-2 py-0.5 rounded font-medium border border-green-100 shadow-sm">
                {newVal || '—'}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const batchStatusColors: Record<string, string> = {
  DRAFTING:          'bg-gray-100 text-gray-700',
  PENDING_APPROVAL:  'bg-yellow-100 text-yellow-800',
  OPEN:              'bg-green-100 text-green-800',
  LOCKED:            'bg-blue-100 text-blue-800',
  DEACTIVATED:       'bg-gray-200 text-gray-600',
  REJECTED:          'bg-red-100 text-red-800',
};

const batchStatusLabels: Record<string, string> = {
  DRAFTING:          'Bản nháp',
  PENDING_APPROVAL:  'Chờ duyệt',
  OPEN:              'Đang mở',
  LOCKED:            'Đã chốt',
  DEACTIVATED:       'Đã đóng',
  REJECTED:          'Đã từ chối',
};

export default function ClassApprovals() {
  const [activeTab, setActiveTab] = useState<RequestType>('CREATE_CLASS');
  const [page, setPage] = useState(1);
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionNote, setRejectionNote] = useState('');

  const { data, isLoading } = useBatchPendingApprovals({
    page,
    size: 10,
    type: activeTab,
  });

  const reviewMutation = useReviewBatch();

  // Fetch full batch details for diff view (live data)
  const { data: liveBatch } = useBatch(selectedBatch?.batchId || 0);

  const handleOpenReview = (batch: Batch) => {
    setSelectedBatch(batch);
    setIsReviewModalOpen(true);
  };

  const handleCloseModals = () => {
    setIsReviewModalOpen(false);
    setIsRejectModalOpen(false);
    setSelectedBatch(null);
    setRejectionNote('');
  };

  const handleApprove = () => {
    if (!selectedBatch) return;
    reviewMutation.mutate(
      { id: selectedBatch.batchId, data: { action: 'APPROVE', version: selectedBatch.version } },
      {
        onSuccess: () => {
          handleCloseModals();
        },
        onError: () => {},
      },
    );
  };

  const handleReject = () => {
    if (!selectedBatch || !rejectionNote.trim()) return;
    reviewMutation.mutate(
      { id: selectedBatch.batchId, data: { action: 'REJECT', rejectionNote, version: selectedBatch.version } },
      {
        onSuccess: () => {
          handleCloseModals();
        },
        onError: () => {},
      },
    );
  };

  return (
    <main className="w-full max-w-7xl mx-auto p-4 md:p-6">
      <div className="flex flex-col gap-6 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">Duyệt lớp học</h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Xem xét và phê duyệt các yêu cầu tạo mới hoặc cập nhật thông tin lớp học từ quản lý.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-6 border-b border-gray-200">
          <button
            className={`pb-2 border-b-2 font-semibold text-lg ${activeTab === 'CREATE_CLASS' ? 'border-blue-600 text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
            onClick={() => { setActiveTab('CREATE_CLASS'); setPage(1); }}
          >
            Yêu cầu mở lớp
          </button>
          <button
            className={`pb-2 border-b-2 font-semibold text-lg ${activeTab === 'UPDATE_METADATA' ? 'border-blue-600 text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
            onClick={() => { setActiveTab('UPDATE_METADATA'); setPage(1); }}
          >
            Cập nhật thông tin
          </button>
        </div>
      </div>

      {/* Data Table */}
      {isLoading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <p className="text-on-surface-variant">Đang tải dữ liệu...</p>
        </div>
      ) : data?.data && data.data.length > 0 ? (
        <div className="bg-surface rounded-xl border border-gray-200 shadow-md overflow-hidden flex-1 flex flex-col min-h-0">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead className="bg-background border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Tên lớp</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Khóa học</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Sĩ số</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Trạng thái</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Ngày yêu cầu</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.data.map((batch) => (
                  <tr key={batch.batchId} className="hover:bg-background transition-colors duration-150">
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-on-surface">{batch.name}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-on-surface-variant">{batch.courseName}</td>
                    <td className="px-4 py-3 text-sm text-on-surface">{batch.currentLearners}/{batch.capacity}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={batch.status}
                        colorMap={batchStatusColors}
                        labelMap={batchStatusLabels}
                      />
                    </td>
                    <td className="px-4 py-3 text-sm text-on-surface-variant">
                      {format(new Date(batch.updatedAt || batch.createdAt), 'dd/MM/yyyy')}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Button variant="outline" size="sm" onClick={() => handleOpenReview(batch)}>
                        Xem chi tiết
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between bg-surface">
              <span className="text-sm text-on-surface-variant">
                Hiển thị {(page - 1) * 10 + 1}-{Math.min(page * 10, data.totalElements)} trên tổng {data.totalElements} yêu cầu
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="w-8 h-8 flex items-center justify-center rounded border border-gray-200 text-on-surface-variant hover:bg-background disabled:opacity-50"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => setPage(p => p + 1)}
                  disabled={page >= data.totalPages}
                  className="w-8 h-8 flex items-center justify-center rounded border border-gray-200 text-on-surface-variant hover:bg-background disabled:opacity-50"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-6 flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-200 rounded-xl bg-surface min-h-[300px]">
          <div className="w-16 h-16 bg-background rounded-full flex items-center justify-center mb-4">
            <BookOpen className="text-disabled" size={32} />
          </div>
          <h3 className="text-lg font-medium text-on-surface mb-1">Chưa có yêu cầu nào</h3>
          <p className="text-sm text-on-surface-variant text-center max-w-md">
            Hiện tại không có yêu cầu nào cần bạn phê duyệt trong mục này.
          </p>
        </div>
      )}

      {/* Review Modal */}
      <Modal
        open={isReviewModalOpen}
        onClose={handleCloseModals}
        title={`Chi tiết yêu cầu: ${activeTab === 'CREATE_CLASS' ? 'Mở lớp mới' : 'Cập nhật thông tin lớp'}`}
        size="xl"
        footer={
          <div className="flex justify-end space-x-3 w-full">
            <Button variant="error" onClick={() => setIsRejectModalOpen(true)}>
              Từ chối
            </Button>
            <Button variant="primary" onClick={handleApprove} disabled={reviewMutation.isPending}>
              {reviewMutation.isPending ? 'Đang xử lý...' : 'Phê duyệt'}
            </Button>
          </div>
        }
      >
        {selectedBatch && (
          <div className="max-h-[70vh] overflow-y-auto -mx-2 px-2">
            {activeTab === 'CREATE_CLASS' ? (
              /* ═══ Branch A: CREATE — Read-only form view ═══ */
              <div className="grid gap-6 grid-cols-1">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <InfoField icon={FileText} label="Khóa học" value={selectedBatch.courseName || '—'} />
                    </div>
                    <InfoField icon={BookOpen} label="Tên lớp" value={selectedBatch.name} />
                    <InfoField icon={Users} label="Sĩ số tối đa" value={`${selectedBatch.capacity} học viên`} />
                    <div className="sm:col-span-2">
                      <InfoField icon={MapPin} label="Địa điểm thi" value={selectedBatch.examLocationName || '—'} />
                    </div>
                    <InfoField icon={Calendar} label="Ngày bắt đầu" value={format(new Date(selectedBatch.startDate), 'dd/MM/yyyy')} />
                    <InfoField icon={Calendar} label="Ngày kết thúc" value={format(new Date(selectedBatch.endDate), 'dd/MM/yyyy')} />
                  </div>
                  {selectedBatch.note && (
                    <div className="pt-2">
                      <InfoField icon={AlignLeft} label="Ghi chú" value={selectedBatch.note} />
                    </div>
                  )}
                  <div className="pt-4 mt-2 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 py-2 px-3 rounded-lg border border-gray-100">
                      <User size={16} className="text-gray-400" />
                      <span>Người yêu cầu: <strong className="text-gray-900">{selectedBatch.createdByName || selectedBatch.createdBy}</strong></span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 py-2 px-3 rounded-lg border border-gray-100">
                      <Clock size={16} className="text-gray-400" />
                      <span>Thời gian: <strong className="text-gray-900">{new Date(selectedBatch.createdAt).toLocaleString('vi-VN')}</strong></span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ═══ Branch B: UPDATE — Visual Diff UI (BR-8) ═══ */
              <div className="grid gap-6 grid-cols-1">
                <div className="">

                  {/* Legend */}
                  <div className="flex gap-4 mb-4 text-xs">
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-red-100 border border-red-300" />
                      Dữ liệu hiện tại
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-green-100 border border-green-300" />
                      Dữ liệu đề xuất
                    </span>
                  </div>

                  {liveBatch && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <DiffField icon={BookOpen} label="Tên lớp" oldVal={liveBatch.name} newVal={selectedBatch.name} />
                      <DiffField icon={Users} label="Sĩ số tối đa" oldVal={`${liveBatch.capacity} học viên`} newVal={`${selectedBatch.capacity} học viên`} />
                      <div className="sm:col-span-2">
                        <DiffField icon={MapPin} label="Địa điểm thi" oldVal={liveBatch.examLocationName || '—'} newVal={selectedBatch.examLocationName || '—'} />
                      </div>
                      <DiffField
                        icon={Calendar}
                        label="Ngày bắt đầu"
                        oldVal={format(new Date(liveBatch.startDate), 'dd/MM/yyyy')}
                        newVal={format(new Date(selectedBatch.startDate), 'dd/MM/yyyy')}
                      />
                      <DiffField
                        icon={Calendar}
                        label="Ngày kết thúc"
                        oldVal={format(new Date(liveBatch.endDate), 'dd/MM/yyyy')}
                        newVal={format(new Date(selectedBatch.endDate), 'dd/MM/yyyy')}
                      />
                      {/* Ghi chú */}
                      <div className="sm:col-span-2">
                        <DiffField icon={AlignLeft} label="Ghi chú" oldVal={liveBatch.note || '—'} newVal={selectedBatch.note || '—'} />
                      </div>
                    </div>
                  )}

                  {!liveBatch && (
                    <div className="py-6 text-center text-on-surface-variant">Đang tải dữ liệu gốc...</div>
                  )}

                  <div className="pt-3 mt-4 border-t border-gray-100 text-xs text-on-surface-variant">
                    <p>Người yêu cầu: <strong>{selectedBatch.updatedByName || selectedBatch.updatedBy}</strong></p>
                    <p className="mt-1">Thời gian: {new Date(selectedBatch.updatedAt).toLocaleString('vi-VN')}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal
        open={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Lý do từ chối"
        size="md"
        footer={
          <div className="flex justify-end space-x-3 w-full">
            <Button variant="outline" onClick={() => setIsRejectModalOpen(false)}>
              Hủy
            </Button>
            <Button variant="error" onClick={handleReject} disabled={reviewMutation.isPending || !rejectionNote.trim()}>
              {reviewMutation.isPending ? 'Đang xử lý...' : 'Xác nhận Từ chối'}
            </Button>
          </div>
        }
      >
        <div className="py-2">
          <p className="text-sm text-on-surface-variant mb-4">
            Vui lòng cung cấp lý do từ chối yêu cầu này. Thông tin này sẽ được gửi đến người quản lý.
          </p>
          <textarea
            className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            rows={5}
            placeholder="Nhập lý do chi tiết..."
            value={rejectionNote}
            onChange={(e) => setRejectionNote(e.target.value)}
          />
        </div>
      </Modal>
    </main>
  );
}

// ─── Simple read-only field helper ──────────────────────────────────
function InfoField({ label, value, icon: Icon }: { label: string; value: string; icon?: any }) {
  return (
    <div className="flex gap-3 items-start p-3 bg-gray-50/50 rounded-xl border border-gray-100 hover:border-gray-200 hover:bg-white hover:shadow-sm transition-all duration-200 group">
      {Icon && (
        <div className="mt-0.5 p-2 bg-white group-hover:bg-blue-50 rounded-lg shadow-sm border border-gray-100 group-hover:border-blue-100 text-gray-500 group-hover:text-primary transition-colors">
          <Icon size={16} />
        </div>
      )}
      <div>
        <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">{label}</span>
        <p className="text-sm font-medium text-gray-900 mt-0.5 leading-relaxed">{value}</p>
      </div>
    </div>
  );
}
