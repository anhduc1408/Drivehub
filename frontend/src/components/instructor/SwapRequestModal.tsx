// c:\Code\DoAn\frontend\src\components\instructor\SwapRequestModal.tsx
import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store';
import { useGetInstructors, useCreateSwapRequest, useGetInstructorsWithAssignments } from '@/hooks/useSwap';
import { Modal, Button, Select, Input } from '@/components/ui';
import { AlertCircle, User, Calendar, Clock, HelpCircle } from 'lucide-react';
import { SwapType } from '@/types/swap';
import { cn } from '@/lib/utils';

interface SwapRequestModalProps {
  open: boolean;
  onClose: () => void;
  defaultDate: string; // yyyy-MM-dd
  defaultTimeSlot?: number;
}

const slotTimes: Record<number, string> = {
  1: '07:00 - 08:00',
  2: '08:00 - 09:00',
  3: '09:00 - 10:00',
  4: '10:00 - 11:00',
  5: '11:00 - 12:00',
  6: '13:00 - 14:00',
  7: '14:00 - 15:00',
  8: '15:00 - 16:00',
  9: '16:00 - 17:00',
  10: '17:00 - 18:00',
  11: '18:00 - 19:00',
};

const getSlotTime = (slot: number) => slotTimes[slot] || `Ca ${slot}`;

export function SwapRequestModal({
  open,
  onClose,
  defaultDate,
  defaultTimeSlot,
}: SwapRequestModalProps) {
  const { user } = useAuthStore();
  const { data: instructors = [], isLoading: isLoadingInstructors } = useGetInstructors();
  const { data: assignmentsMap = {} } = useGetInstructorsWithAssignments();
  const createSwapMutation = useCreateSwapRequest();

  // Form states
  const [swapType, setSwapType] = useState<SwapType>(defaultTimeSlot ? 'SLOT' : 'DAY');
  const [receiverId, setReceiverId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setSwapType(defaultTimeSlot ? 'SLOT' : 'DAY');
      setReceiverId('');
      setNote('');
      setValidationError(null);
    }
  }, [open, defaultTimeSlot]);

  // Filter out the current logged-in instructor and only allow those on same location/course
  const otherInstructors = instructors.filter((inst) => {
    const instId = inst.userId ?? inst.id;
    const currentUserId = user?.userId ?? user?.id;
    if (!instId || !currentUserId || instId === currentUserId) return false;

    const currentAssignment = assignmentsMap[Number(currentUserId)];
    if (!currentAssignment) return false;

    const instAssignment = assignmentsMap[Number(instId)];
    if (!instAssignment) return false;

    return (
      instAssignment.locationId === currentAssignment.locationId &&
      instAssignment.courseId === currentAssignment.courseId
    );
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!receiverId) {
      setValidationError('Vui lòng chọn giảng viên muốn đổi lịch');
      return;
    }

    setValidationError(null);

    createSwapMutation.mutate(
      {
        receiverId: Number(receiverId),
        swapType,
        targetDate: defaultDate,
        timeSlot: swapType === 'SLOT' ? defaultTimeSlot : undefined,
        note: note.trim() || undefined,
      },
      {
        onSuccess: () => {
          onClose();
        },
      }
    );
  };

  const formattedDate = defaultDate
    ? defaultDate.split('-').reverse().join('/')
    : '';

  const getWeekRange = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    const current = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    const day = current.getDay();
    const distanceToMonday = day === 0 ? -6 : 1 - day;
    
    const monday = new Date(current);
    monday.setDate(current.getDate() + distanceToMonday);
    
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const fMon = monday.toLocaleDateString('vi-VN');
    const fSun = sunday.toLocaleDateString('vi-VN');
    return `${fMon} - ${fSun}`;
  };

  return (
    <Modal open={open} onClose={onClose} title="Yêu cầu đổi lịch giảng dạy" size="md">
      <form onSubmit={handleSubmit} className="space-y-6 py-2">
        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3 text-sm text-blue-800">
          <HelpCircle size={20} className="shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Yêu cầu của bạn sẽ được gửi ở trạng thái <strong>Chờ duyệt (Pending)</strong>. Giảng viên nhận yêu cầu sẽ nhận được thông báo in-app và có quyền chấp nhận hoặc từ chối.
          </p>
        </div>

        {/* Selected Slot Information */}
        <div className="bg-background border border-default rounded-xl p-4 space-y-2 text-sm shadow-inner">
          <div className="flex justify-between items-center">
            <span className="text-on-surface-variant font-medium">Giảng viên gửi:</span>
            <span className="font-bold text-on-surface">{user?.fullName || user?.email}</span>
          </div>
          <div className="flex justify-between items-center border-t border-default/50 pt-2">
            <span className="text-on-surface-variant font-medium">Ca học đã chọn:</span>
            <span className="font-semibold text-slate-700">
              {defaultTimeSlot ? `${getSlotTime(defaultTimeSlot)} ` : ''}({formattedDate})
            </span>
          </div>
        </div>

        {/* Swap Scope Selection */}
        <div className="space-y-2.5">
          <label className="text-sm font-semibold text-slate-700 block">Phạm vi đổi lịch</label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { 
                value: 'SLOT', 
                label: 'Theo ca', 
                desc: defaultTimeSlot ? getSlotTime(defaultTimeSlot) : 'Không có ca chọn', 
                disabled: !defaultTimeSlot 
              },
              { value: 'DAY', label: 'Theo ngày', desc: formattedDate, disabled: false },
              { value: 'WEEK', label: 'Theo tuần', desc: getWeekRange(defaultDate), disabled: false },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={opt.disabled}
                onClick={() => setSwapType(opt.value as SwapType)}
                className={cn(
                  'flex flex-col items-center justify-center p-3 rounded-xl border transition-all text-center',
                  opt.disabled
                    ? 'border-slate-100 bg-background/50 text-disabled cursor-not-allowed opacity-50'
                    : swapType === opt.value
                      ? 'border-primary bg-primary-50/50 ring-1 ring-primary'
                      : 'border-default bg-surface hover:bg-background'
                )}
              >
                <span className={cn(
                  'text-sm font-bold', 
                  opt.disabled 
                    ? 'text-disabled' 
                    : swapType === opt.value 
                      ? 'text-primary-700' 
                      : 'text-on-surface'
                )}>
                  {opt.label}
                </span>
                <span className="text-[10px] text-disabled mt-1 truncate w-full max-w-[120px]" title={opt.desc}>
                  {opt.desc}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Select Target Instructor */}
        <div className="space-y-2">
          <label htmlFor="receiver-select" className="text-sm font-semibold text-slate-700 block">
            Chọn giảng viên nhận đổi lịch
          </label>
          <select
            id="receiver-select"
            value={receiverId}
            onChange={(e) => {
              setReceiverId(e.target.value);
              setValidationError(null);
            }}
            disabled={isLoadingInstructors}
            className="w-full rounded-xl border border-strong bg-surface px-3.5 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary shadow-md outline-none transition-all"
          >
            <option value="">-- Chọn giảng viên --</option>
            {otherInstructors.map((inst) => {
              const instId = inst.userId ?? inst.id;
              return (
                <option key={instId} value={instId}>
                  {inst.fullName || inst.email} ({inst.phone})
                </option>
              );
            })}
          </select>
          {isLoadingInstructors && (
            <span className="text-xs text-disabled">Đang tải danh sách giảng viên...</span>
          )}
        </div>

        {/* Notes Textarea */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-sm font-semibold text-slate-700">
            <label htmlFor="swap-note">Ghi chú gửi giảng viên (Không bắt buộc)</label>
            <span className={cn('text-xs font-normal', note.length > 240 ? 'text-red-500 font-medium' : 'text-disabled')}>
              {note.length}/255
            </span>
          </div>
          <textarea
            id="swap-note"
            rows={3}
            maxLength={255}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nhập lý do đổi lịch hoặc lời nhắn cho giảng viên nhận..."
            className="w-full rounded-xl border border-strong px-4 py-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary shadow-md outline-none resize-none transition-all"
          />
        </div>

        {/* Validation Error */}
        {validationError && (
          <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-xl border border-red-200 text-xs font-medium">
            <AlertCircle size={15} className="shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Actions Button Row */}
        <div className="flex gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            className="flex-1 h-11"
            onClick={onClose}
            disabled={createSwapMutation.isPending}
          >
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="flex-1 h-11"
            loading={createSwapMutation.isPending}
          >
            Gửi yêu cầu
          </Button>
        </div>
      </form>
    </Modal>
  );
}
