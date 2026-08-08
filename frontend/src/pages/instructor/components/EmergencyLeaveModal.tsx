import React, { useState, useRef } from 'react';
import { AlertTriangle, Upload, X, Loader2, FileImage, CheckCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { uploadService } from '@/services/upload.service';
import { useToast } from '@/hooks/useToast';

interface EmergencyLeaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string, evidenceUrl?: string) => void;
  isLoading?: boolean;
  slotInfo?: {
    date: string;
    timeSlot: number;
    learnerName?: string;
  };
}

export function EmergencyLeaveModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  slotInfo,
}: EmergencyLeaveModalProps) {
  const [reason, setReason] = useState('');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [evidenceUrl, setEvidenceUrl] = useState<string | undefined>(undefined);
  const [isUploading, setIsUploading] = useState(false);
  const [reasonError, setReasonError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { error: toastError } = useToast();

  const formatSlotLabel = (slot: number) => {
    const startHour = slot <= 5 ? 6 + slot : 7 + slot;
    return `Ca ${slot} (${String(startHour).padStart(2, '0')}:00 – ${String(startHour + 1).padStart(2, '0')}:00)`;
  };

  const formatDate = (d: string) => {
    if (!d) return '';
    const [y, m, day] = d.split('-');
    return `${day}/${m}/${y}`;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      toastError('Chỉ chấp nhận ảnh (JPG, PNG, WEBP) hoặc PDF');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toastError('File không được vượt quá 10MB');
      return;
    }

    setEvidenceFile(file);
    setIsUploading(true);
    try {
      const url = await uploadService.uploadImage(file);
      setEvidenceUrl(url);
    } catch {
      toastError('Upload file thất bại, vui lòng thử lại');
      setEvidenceFile(null);
    } finally {
      setIsUploading(false);
    }
  };

  const removeFile = () => {
    setEvidenceFile(null);
    setEvidenceUrl(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = () => {
    if (!reason.trim()) {
      setReasonError('Vui lòng nhập lý do nghỉ khẩn cấp');
      return;
    }
    if (reason.trim().length < 10) {
      setReasonError('Lý do phải có ít nhất 10 ký tự');
      return;
    }
    setReasonError('');
    onConfirm(reason.trim(), evidenceUrl);
  };

  const handleClose = () => {
    setReason('');
    setReasonError('');
    setEvidenceFile(null);
    setEvidenceUrl(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onClose();
  };

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Báo bận khẩn cấp"
      size="md"
    >
      <div className="py-2 space-y-5">
        {/* Warning Banner */}
        <div className="flex items-start gap-3 p-4 bg-rose-50 border border-rose-200 rounded-xl">
          <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold text-rose-800 mb-1">Lưu ý quan trọng</p>
            <p className="text-rose-700">
              Hành động này sẽ <strong>hủy ca học</strong> của học viên và hoàn lại quỹ giờ cho họ.
              Email thông báo sẽ được gửi đến học viên và quản lý.
            </p>
          </div>
        </div>

        {/* Slot Info */}
        {slotInfo && (
          <div className="bg-surface-container-lowest border border-surface-variant rounded-xl p-4 space-y-2 text-sm">
            <p className="font-semibold text-on-surface-variant text-xs uppercase tracking-wide mb-2">
              Thông tin ca học sẽ bị hủy
            </p>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Ngày học</span>
              <span className="font-bold text-on-surface">{formatDate(slotInfo.date)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Ca học</span>
              <span className="font-bold text-on-surface">{formatSlotLabel(slotInfo.timeSlot)}</span>
            </div>
            {slotInfo.learnerName && (
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Học viên</span>
                <span className="font-bold text-on-surface">{slotInfo.learnerName}</span>
              </div>
            )}
          </div>
        )}

        {/* Reason Input */}
        <div>
          <label className="block text-sm font-semibold text-on-surface mb-1.5">
            Lý do nghỉ khẩn cấp <span className="text-rose-500">*</span>
          </label>
          <textarea
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (reasonError) setReasonError('');
            }}
            placeholder="Mô tả lý do nghỉ khẩn cấp của bạn (ví dụ: tai nạn giao thông, bệnh cấp tính...)"
            rows={4}
            maxLength={1000}
            className={`w-full px-4 py-3 border rounded-xl text-sm resize-none focus:outline-none focus:ring-2 transition-all ${reasonError
                ? 'border-rose-400 focus:ring-rose-300 bg-rose-50/30'
                : 'border-surface-variant focus:ring-primary/30 focus:border-primary bg-surface-container-lowest'
              }`}
          />
          <div className="flex justify-between mt-1">
            {reasonError ? (
              <p className="text-xs text-rose-600 font-medium">{reasonError}</p>
            ) : (
              <span />
            )}
            <span className="text-xs text-on-surface-variant ml-auto">
              {reason.length}/1000
            </span>
          </div>
        </div>

        {/* Evidence Upload */}
        <div>
          <label className="block text-sm font-semibold text-on-surface mb-1.5">
            File minh chứng{' '}
            <span className="text-on-surface-variant font-normal">(tùy chọn — ảnh hoặc PDF, tối đa 10MB)</span>
          </label>

          {!evidenceFile ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-surface-variant rounded-xl py-6 flex flex-col items-center gap-2 text-on-surface-variant hover:border-primary/50 hover:text-primary hover:bg-primary/5 transition-all cursor-pointer"
            >
              <Upload className="w-6 h-6" />
              <span className="text-sm font-medium">Nhấn để chọn file</span>
              <span className="text-xs">JPG, PNG, WEBP, PDF — Tối đa 10MB</span>
            </button>
          ) : (
            <div className="border border-surface-variant rounded-xl p-3 flex items-center gap-3 bg-surface-container-lowest">
              {isUploading ? (
                <Loader2 className="w-5 h-5 text-primary animate-spin flex-shrink-0" />
              ) : evidenceUrl ? (
                <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              ) : (
                <FileImage className="w-5 h-5 text-on-surface-variant flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-on-surface truncate">{evidenceFile.name}</p>
                <p className="text-xs text-on-surface-variant">
                  {isUploading
                    ? 'Đang upload...'
                    : evidenceUrl
                      ? 'Upload thành công'
                      : 'Chờ upload...'}
                </p>
              </div>
              {!isUploading && (
                <button
                  type="button"
                  onClick={removeFile}
                  className="p-1 rounded-full hover:bg-rose-100 text-on-surface-variant hover:text-rose-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={handleClose}
            disabled={isLoading || isUploading}
            className="flex-1 py-2.5 border border-surface-variant rounded-xl text-sm font-semibold text-on-surface-variant hover:bg-surface-container transition-colors disabled:opacity-50"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isLoading || isUploading}
            className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang xử lý...
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4" />
                Xác nhận báo bận
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}
