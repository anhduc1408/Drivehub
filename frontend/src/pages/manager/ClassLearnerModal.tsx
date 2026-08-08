import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useEligibleLearners, useAddLearners, useRemoveLearner, useBatchLearners } from '@/hooks/useBatch';
import type { Batch, EligibleLearner } from '@/types/batch';
import { useToastStore } from '@/store';
import { Search, UserPlus, UserMinus, Users, UserX, Eye, Download } from 'lucide-react';
import { batchService } from '@/services/batch.service';

// ============================================================
// CLASS LEARNER MODAL — Add/Remove learners (UC-10)
// This is a completely new component with no Course equivalent
// ============================================================

interface ClassLearnerModalProps {
  open: boolean;
  onClose: () => void;
  batch: Batch;
}

export default function ClassLearnerModal({ open, onClose, batch }: ClassLearnerModalProps) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const navigate = useNavigate();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const { success, error: toastError } = useToastStore();
  const [activeTab, setActiveTab] = useState<'ENROLLED' | 'ADD'>('ENROLLED');

  const [enrolledPage, setEnrolledPage] = useState(1);
  const enrolledItemsPerPage = 10;

  const { data: enrolledLearners, isLoading: isLoadingEnrolled } = useBatchLearners(batch.batchId);

  const totalEnrolledPages = Math.ceil((enrolledLearners?.length || 0) / enrolledItemsPerPage);
  const paginatedEnrolledLearners = enrolledLearners?.slice((enrolledPage - 1) * enrolledItemsPerPage, enrolledPage * enrolledItemsPerPage) || [];

  // BR-5: Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: eligibleData, isLoading } = useEligibleLearners(batch.batchId, {
    page,
    size: 20,
    search: debouncedSearch || undefined,
  });

  const [confirmRemoveId, setConfirmRemoveId] = useState<number | null>(null);

  const addMutation = useAddLearners();
  const removeMutation = useRemoveLearner();

  const currentLearnersCount = enrolledLearners ? enrolledLearners.length : batch.currentLearners;
  const availableSlots = Math.max(0, batch.capacity - currentLearnersCount);
  const isFull = availableSlots === 0;

  useEffect(() => {
    if (isFull && activeTab === 'ADD') {
      setActiveTab('ENROLLED');
    }
  }, [isFull, activeTab]);

  const toggleSelect = useCallback((id: number) => {
    setSelectedIds(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= availableSlots) {
        toastError('Lỗi', `Chỉ có thể thêm tối đa ${availableSlots} học viên nữa`);
        return prev;
      }
      return [...prev, id];
    });
  }, [availableSlots, toastError]);

  const handleAddSelected = async () => {
    if (selectedIds.length === 0) return;
    try {
      await addMutation.mutateAsync({ id: batch.batchId, data: { learnerCourseIds: selectedIds } });
      success('Thành công', 'Đã thêm học viên vào lớp');
      setSelectedIds([]);
      setActiveTab('ENROLLED');
    } catch (err: any) {
      toastError('Lỗi', err?.response?.data?.message || 'Có lỗi xảy ra');
    }
  };

  const handleRemoveLearner = async () => {
    if (!confirmRemoveId) return;
    try {
      await removeMutation.mutateAsync({ id: batch.batchId, learnerCourseId: confirmRemoveId });
      success('Thành công', 'Đã xóa học viên khỏi lớp');
      setConfirmRemoveId(null);
    } catch (err: any) {
      toastError('Lỗi', err?.response?.data?.message || 'Không thể xóa học viên');
    }
  };

  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const blob = await batchService.exportLearners(batch.batchId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `danh_sach_hoc_vien_lop_${batch.batchId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      success('Thành công', 'Đã xuất danh sách học viên');
    } catch (e: any) {
      let errMsg = 'Không thể xuất danh sách học viên';
      if (e?.response?.data instanceof Blob) {
        try {
          const text = await e.response.data.text();
          const json = JSON.parse(text);
          errMsg = json.message || errMsg;
        } catch (err) {}
      } else if (e?.response?.data?.message) {
        errMsg = e.response.data.message;
      }
      toastError('Lỗi', errMsg);
    } finally {
      setIsExporting(false);
    }
  };

  const learners = eligibleData?.data || [];

  return (
    <Modal open={open} onClose={onClose} title="Quản lý học viên trong lớp" size="full">
      <div className="flex flex-col h-full px-2">
        {/* Capacity indicator at top, neat and horizontal */}
        <div className="flex items-center justify-between bg-blue-50/50 border border-blue-100 p-3 rounded-lg mb-4">
           <div className="flex items-center gap-3">
             <div className="bg-blue-100 p-2 rounded-full">
               <Users size={18} className="text-blue-600" />
             </div>
             <div>
               <h3 className="text-sm font-semibold text-blue-900">Thông tin sĩ số</h3>
               <p className="text-xs text-blue-600 mt-0.5">Hiện còn {availableSlots} chỗ trống có thể thêm</p>
             </div>
           </div>
           
           <div className="flex items-center gap-4 w-[30%] min-w-[200px]">
             <div className="flex-1">
               <div className="flex justify-between items-center mb-1">
                 <span className="text-xs font-medium text-blue-800">Sĩ số</span>
                 <span className="text-xs font-bold text-blue-900">{currentLearnersCount}/{batch.capacity}</span>
               </div>
               <div className="w-full bg-blue-200/60 rounded-full h-2">
                 <div
                   className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                   style={{ width: `${Math.min(100, (currentLearnersCount / batch.capacity) * 100)}%` }}
                 />
               </div>
             </div>
           </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-6 border-b border-gray-200 mb-4">
          <button
            onClick={() => setActiveTab('ENROLLED')}
            className={`py-3 text-sm font-medium border-b-2 transition-colors -mb-px ${activeTab === 'ENROLLED' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
          >
            Học viên trong lớp ({enrolledLearners?.length || 0})
          </button>
          <button
            onClick={() => { if (!isFull) setActiveTab('ADD'); }}
            disabled={isFull}
            title={isFull ? 'Lớp đã đủ sĩ số' : ''}
            className={`py-3 text-sm font-medium border-b-2 transition-colors -mb-px ${activeTab === 'ADD' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} ${isFull ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            Thêm học viên
          </button>
        </div>

        {activeTab === 'ENROLLED' && (
          <>
          <div className="border border-gray-200 rounded-lg overflow-hidden flex flex-col">
            <div className="p-3 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
              <span className="text-sm font-medium text-gray-700">
                Tổng số: {enrolledLearners?.length || 0} học viên
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                loading={isExporting}
                disabled={!enrolledLearners || enrolledLearners.length === 0}
                leftIcon={<Download size={16} />}
              >
                Xuất Excel
              </Button>
            </div>
            <div>
            {isLoadingEnrolled ? (
              <div className="p-8 text-center text-on-surface-variant">Đang tải...</div>
            ) : !enrolledLearners || enrolledLearners.length === 0 ? (
              <div className="p-8 text-center text-on-surface-variant">
                <Users className="mx-auto mb-2 text-disabled" size={32} />
                <p>Chưa có học viên nào trong lớp</p>
              </div>
            ) : (
              <table className="w-full text-left bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-3 text-sm font-semibold text-gray-600 w-[5%]">STT</th>
                    <th className="px-6 py-3 text-sm font-semibold text-gray-600 w-[25%]">Họ tên học viên</th>
                    <th className="px-6 py-3 text-sm font-semibold text-gray-600 w-[30%]">Email</th>
                    <th className="px-6 py-3 text-sm font-semibold text-gray-600 w-[20%]">Số điện thoại</th>
                    <th className="px-6 py-3 text-sm font-semibold text-gray-600 text-left w-[20%] whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedEnrolledLearners.map((learner, index) => (
                    <tr key={learner.registrationId || learner.userId} className="hover:bg-blue-50/50 transition-colors">
                      <td className="px-6 py-3 text-sm text-gray-900 text-center">
                        {(enrolledPage - 1) * enrolledItemsPerPage + index + 1}
                      </td>
                      <td className="px-6 py-3 text-sm text-gray-900 font-medium">{learner.fullName}</td>
                      <td className="px-6 py-3 text-sm text-gray-600">{learner.email}</td>
                      <td className="px-6 py-3 text-sm text-gray-600">{learner.phone}</td>
                      <td className="px-6 py-3 text-left whitespace-nowrap">
                        <div className="flex items-center justify-start gap-3 -ml-3">
                          <button
                            onClick={() => window.open(`/sale/verification/${learner.registrationId}?viewOnly=true`, '_blank')}
                            className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-3 py-1.5 rounded-md transition-colors"
                          >
                            Xem hồ sơ
                          </button>
                          <button
                            onClick={() => setConfirmRemoveId(learner.registrationId!)}
                            disabled={removeMutation.isPending}
                            className="text-sm font-medium text-red-600 hover:text-red-800 hover:bg-red-50 px-3 py-1.5 rounded-md transition-colors disabled:opacity-50"
                          >
                            Xóa khỏi lớp
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            </div>
          </div>
            
            {/* Pagination Controls */}
            {enrolledLearners && (
              <div className="mt-3 flex items-center justify-between">
                <span className="text-sm text-gray-500">
                  Trang {enrolledPage} / {Math.max(1, totalEnrolledPages)}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={enrolledPage === 1}
                    onClick={() => setEnrolledPage(prev => Math.max(1, prev - 1))}
                  >
                    Trước
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={enrolledPage >= totalEnrolledPages}
                    onClick={() => setEnrolledPage(prev => Math.min(Math.max(1, totalEnrolledPages), prev + 1))}
                  >
                    Sau
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'ADD' && (
          <>
            {/* Search */}
            <div className="relative mt-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-disabled" size={18} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 pl-10 pr-4 bg-surface border border-gray-300 rounded-lg text-sm text-on-surface focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                placeholder="Tìm theo tên, email, SĐT..."
              />
            </div>

            {/* Eligible learners list */}
            <div className="border border-gray-200 rounded-lg overflow-hidden flex flex-col mt-4">
              <div>
              {isLoading ? (
                <div className="p-8 text-center text-on-surface-variant">Đang tải...</div>
              ) : learners.length === 0 ? (
                <div className="p-8 text-center text-on-surface-variant">
                  <Users className="mx-auto mb-2 text-disabled" size={32} />
                  <p>Không tìm thấy học viên đủ điều kiện</p>
                </div>
              ) : (
                <table className="w-full text-left bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                  <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                    <tr>
                      <th className="px-6 py-3 w-12 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.length === learners.length && learners.length > 0}
                          onChange={() => {
                            if (selectedIds.length === Math.min(learners.length, availableSlots) || selectedIds.length === learners.length) {
                              setSelectedIds([]);
                            } else {
                              setSelectedIds(learners.map(l => l.registrationId!).slice(0, availableSlots));
                            }
                          }}
                          className="rounded border-gray-300 w-4 h-4 cursor-pointer"
                        />
                      </th>
                      <th className="px-6 py-3 text-sm font-semibold text-gray-600 w-1/3">Họ tên học viên</th>
                      <th className="px-6 py-3 text-sm font-semibold text-gray-600 w-1/3">Email</th>
                      <th className="px-6 py-3 text-sm font-semibold text-gray-600 w-1/3">Số điện thoại</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {learners.map((learner) => (
                      <tr
                        key={learner.registrationId || learner.userId}
                        className={`hover:bg-blue-50 cursor-pointer transition-colors ${selectedIds.includes(learner.registrationId!) ? 'bg-blue-50' : ''}`}
                        onClick={() => toggleSelect(learner.registrationId!)}
                      >
                        <td className="px-6 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(learner.registrationId!)}
                            onChange={() => toggleSelect(learner.registrationId!)}
                            className="rounded border-gray-300 w-4 h-4 cursor-pointer"
                          />
                        </td>
                        <td className="px-6 py-3 text-sm text-gray-900 font-medium">{learner.fullName}</td>
                        <td className="px-6 py-3 text-sm text-gray-600">{learner.email}</td>
                        <td className="px-6 py-3 text-sm text-gray-600">{learner.phone}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              </div>
            </div>

            {/* Pagination for eligible learners */}
            {eligibleData && (
              <div className="mt-3 flex items-center justify-between">
                <span className="text-sm text-gray-500">
                  Trang {page} / {Math.max(1, eligibleData.totalPages)}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage(prev => Math.max(1, prev - 1))}
                  >
                    Trước
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= Math.max(1, eligibleData.totalPages)}
                    onClick={() => setPage(prev => prev + 1)}
                  >
                    Sau
                  </Button>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-between items-center pt-4 border-t border-gray-200 mt-4">
              <span className="text-sm text-on-surface-variant">
                Đã chọn: <strong>{selectedIds.length}</strong> học viên
              </span>
              <div className="flex gap-3">
                <Button variant="outline" onClick={onClose}>Đóng</Button>
                <Button
                  onClick={handleAddSelected}
                  disabled={selectedIds.length === 0 || addMutation.isPending}
                  loading={addMutation.isPending}
                  leftIcon={<UserPlus size={16} />}
                >
                  Thêm {selectedIds.length > 0 ? `(${selectedIds.length})` : ''} học viên
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmRemoveId !== null}
        onClose={() => setConfirmRemoveId(null)}
        onConfirm={handleRemoveLearner}
        title="Xóa học viên khỏi lớp"
        message="Bạn có chắc chắn muốn xóa học viên này khỏi lớp không? Hành động này không thể hoàn tác."
        variant="danger"
        confirmLabel="Xóa học viên"
        loading={removeMutation.isPending}
      />
    </Modal>
  );
}
