import React, { useState } from 'react';
import { Button, Input, Modal } from '@/components/ui';
import { AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { useRequestDeactivate } from '@/hooks/useCourse';

interface DeactivateCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: number;
}

export default function DeactivateCourseModal({
  isOpen,
  onClose,
  courseId,
}: DeactivateCourseModalProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const { success: toastSuccess, error: toastError } = useToast();
  
  const { mutate: deactivate, isPending } = useRequestDeactivate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Vui lòng nhập lý do để Owner phê duyệt.');
      return;
    }

    deactivate(
      { id: courseId, reason },
      {
        onSuccess: () => {
          toastSuccess('Đã gửi yêu cầu ngừng hoạt động thành công');
          setReason('');
          setError('');
          onClose();
        },
        onError: (err: any) => {
          if (err?.response?.data?.code === 1018) {
            toastError('Trạng thái khóa học đã thay đổi, vui lòng tải lại trang.');
          } else {
            toastError('Đã xảy ra lỗi khi gửi yêu cầu. Vui lòng thử lại.');
          }
        },
      }
    );
  };

  const handleClose = () => {
    setReason('');
    setError('');
    onClose();
  };

  return (
    <Modal open={isOpen} onClose={handleClose} title="Yêu cầu ngừng hoạt động khóa học">
      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-yellow-400" aria-hidden="true" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                Yêu cầu này sẽ được gửi tới Owner để phê duyệt. Khóa học vẫn sẽ hoạt động bình thường trong thời gian chờ.
              </p>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="reason" className="block text-sm font-medium text-gray-700 mb-1">
            Lý do yêu cầu ngừng hoạt động <span className="text-red-500">*</span>
          </label>
          <textarea
            id="reason"
            rows={4}
            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${error ? 'border-red-500 focus:ring-red-500' : 'border-strong'}`}
            placeholder="Nhập lý do chi tiết..."
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError('');
            }}
          />
          {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={handleClose} disabled={isPending}>
            Hủy
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Đang gửi...' : 'Gửi yêu cầu'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
