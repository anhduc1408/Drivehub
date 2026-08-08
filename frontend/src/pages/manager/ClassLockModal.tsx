import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui';
import { useLockBatch } from '@/hooks/useBatch';
import type { Batch } from '@/types/batch';
import { useToastStore } from '@/store';
import { Lock, AlertTriangle } from 'lucide-react';

// ============================================================
// CLASS LOCK MODAL — Confirmation dialog for locking a class (UC-11)
// Requires typing the exact class name to confirm
// ============================================================

interface ClassLockModalProps {
  open: boolean;
  onClose: () => void;
  batch: Batch;
}

export default function ClassLockModal({ open, onClose, batch }: ClassLockModalProps) {
  const [confirmName, setConfirmName] = useState('');
  const { success, error: toastError } = useToastStore();
  const lockMutation = useLockBatch();

  const isValid = confirmName === batch.name;

  const handleLock = async () => {
    if (!isValid) return;
    try {
      await lockMutation.mutateAsync({
        id: batch.batchId,
        data: { confirmName, version: batch.version },
      });
      success('Thành công', 'Đã chốt lớp thành công');
      setConfirmName('');
      onClose();
    } catch (err: any) {
      toastError('Lỗi', err?.response?.data?.message || 'Chốt lớp thất bại');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Chốt lớp học" size="md">
      <div className="space-y-4">
        {/* Warning */}
        <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={20} />
          <div>
            <p className="text-sm font-medium text-amber-900">Lưu ý: Thao tác này không thể hoàn tác</p>
            <ul className="text-xs text-amber-800 mt-2 space-y-1 list-disc list-inside">
              <li>Lớp sẽ chuyển sang trạng thái <strong>ĐÃ CHỐT</strong> và không thể chỉnh sửa</li>
              <li>Không thể thêm hoặc xóa học viên sau khi chốt</li>
              <li>Tất cả học viên trong lớp sẽ được cập nhật trạng thái</li>
            </ul>
          </div>
        </div>

        {/* Class info */}
        <div className="p-3 bg-background rounded-lg border border-gray-200">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-on-surface-variant">Tên lớp:</span>
              <span className="ml-2 font-medium text-on-surface">{batch.name}</span>
            </div>
            <div>
              <span className="text-on-surface-variant">Sĩ số:</span>
              <span className="ml-2 font-medium text-on-surface">{batch.currentLearners} / {batch.capacity}</span>
            </div>
          </div>
        </div>

        {/* Confirmation input */}
        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">
            Nhập chính xác tên lớp <strong className="text-red-600">{batch.name}</strong> để xác nhận:
          </label>
          <input
            value={confirmName}
            onChange={(e) => setConfirmName(e.target.value)}
            className={`w-full h-10 px-3 bg-surface border rounded-lg text-sm text-on-surface focus:ring-1 outline-none transition-colors ${
              confirmName === ''
                ? 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
                : isValid
                  ? 'border-green-500 focus:border-green-500 focus:ring-green-500'
                  : 'border-red-300 focus:border-red-500 focus:ring-red-500'
            }`}
            placeholder={batch.name}
          />
          {confirmName && !isValid && (
            <p className="text-red-500 text-xs mt-1">Tên lớp chưa khớp</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <Button variant="outline" onClick={onClose}>Hủy</Button>
          <Button
            onClick={handleLock}
            disabled={!isValid || lockMutation.isPending}
            loading={lockMutation.isPending}
            leftIcon={<Lock size={16} />}
            className="bg-red-600 hover:bg-red-700 focus:ring-red-500"
          >
            Chốt lớp
          </Button>
        </div>
      </div>
    </Modal>
  );
}
