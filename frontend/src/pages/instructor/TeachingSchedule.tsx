// c:\Code\DoAn\frontend\src\pages\instructor\TeachingSchedule.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { useGetInstructorSlots, useToggleInstructorBusy, useConfirmAttendance, useToggleInstructorBusyBatch } from '@/hooks/useBookings';
import { useGetPendingSwapRequests, useApproveSwapRequest, useRejectSwapRequest, useGetInstructors, useCreateSwapRequest, useGetInstructorsWithAssignments } from '@/hooks/useSwap';
import { useAuthStore } from '@/store/authStore';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { InstructorSlotResponse } from '@/types/booking';
import { useToast } from '@/hooks/useToast';
import { SwapRequestModal } from '@/components/instructor/SwapRequestModal';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmergencyLeaveModal } from './components/EmergencyLeaveModal';
import { useVehicleTypeRequestByBooking, useSubmitVehicleTypeRequest } from '@/hooks/useVehicleTypeRequest';
import type { VehicleType } from '@/types/vehicleTypeRequest';

// ─── VehicleTypeSection Component ────────────────────────────────────────────
// Chỉ hiển thị khi buổi là COMPLETED.
// Logic: Xe Trung tâm là mặc định (không cần xác nhận).
//        Chỉ gửi yêu cầu khi thầy dùng Xe Cá nhân → Owner duyệt.
function VehicleTypeSection({ bookingId }: { bookingId: number }) {
  const { data: vtRequest, isLoading } = useVehicleTypeRequestByBooking(bookingId);
  const submitMutation = useSubmitVehicleTypeRequest();

  const [showForm, setShowForm] = React.useState(false);
  const [note, setNote] = React.useState('');

  if (isLoading) {
    return (
      <div className="border border-dashed border-neutral-200 rounded-xl p-3 text-center text-xs text-neutral-400">
        Đang tải thông tin loại xe...
      </div>
    );
  }

  const status = vtRequest?.status;

  return (
    <div className="border border-indigo-100 bg-indigo-50/40 rounded-xl p-4 space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-lg">🚗</span>
        <span className="text-sm font-bold text-indigo-900">Loại xe sử dụng</span>
      </div>

      {/* Chưa có yêu cầu nào → đang dùng xe trung tâm (mặc định) */}
      {!status && !showForm && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 bg-white border border-neutral-200 rounded-lg px-3 py-2">
            <span className="text-base">🏢</span>
            <div className="flex-1">
              <p className="text-xs font-semibold text-neutral-700">Xe Trung tâm</p>
              <p className="text-[11px] text-neutral-400">Mặc định — không cần xác nhận</p>
            </div>
            <span className="text-[10px] bg-neutral-100 text-neutral-500 px-2 py-0.5 rounded-full">Mặc định</span>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="w-full text-xs text-indigo-600 hover:text-indigo-800 font-medium underline underline-offset-2 text-center py-1 transition-colors"
          >
            Tôi đã sử dụng xe cá nhân trong buổi này →
          </button>
        </div>
      )}

      {/* Form gửi yêu cầu xe cá nhân */}
      {!status && showForm && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            <span className="text-base">🚗</span>
            <p className="text-xs text-amber-800 font-medium">
              Gửi yêu cầu xác nhận <span className="font-bold">Xe Cá nhân</span> tới Owner
            </p>
          </div>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ghi chú lý do sử dụng xe cá nhân (không bắt buộc)..."
            rows={2}
            className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
          />
          <div className="flex gap-2">
            <button
              onClick={() => { setShowForm(false); setNote(''); }}
              className="flex-1 text-xs border border-neutral-200 rounded-lg py-2 text-neutral-600 hover:bg-neutral-50 transition-colors"
            >
              Huỷ
            </button>
            <Button
              variant="primary"
              size="sm"
              className="flex-1 font-bold text-xs"
              loading={submitMutation.isPending}
              onClick={() => {
                submitMutation.mutate({
                  bookingId,
                  requestedType: 'PRIVATE_VEHICLE',
                  note: note.trim() || undefined,
                });
              }}
            >
              Gửi yêu cầu
            </Button>
          </div>
        </div>
      )}

      {/* Đang chờ duyệt */}
      {status === 'PENDING' && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          <span className="text-lg">⏳</span>
          <div>
            <p className="text-xs font-bold text-amber-800">Đang chờ Owner phê duyệt...</p>
            <p className="text-xs text-amber-700 mt-0.5">
              Yêu cầu xác nhận: <span className="font-semibold">Xe Cá nhân</span>
            </p>
          </div>
        </div>
      )}

      {/* Đã duyệt */}
      {status === 'APPROVED' && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
          <span className="text-lg">✅</span>
          <div>
            <p className="text-xs font-bold text-emerald-800">Đã xác nhận: Xe Cá nhân</p>
            <p className="text-xs text-emerald-600 mt-0.5">Lương buổi này tính theo đơn giá xe cá nhân</p>
          </div>
        </div>
      )}

      {/* Bị từ chối */}
      {status === 'REJECTED' && (
        <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          <span className="text-lg mt-0.5">❌</span>
          <div>
            <p className="text-xs font-bold text-rose-800">Yêu cầu bị từ chối — tính lương Xe Trung tâm</p>
            {vtRequest?.rejectReason && (
              <p className="text-xs text-rose-700 mt-0.5">
                Lý do: <span className="font-medium">{vtRequest.rejectReason}</span>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TeachingSchedule() {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  const { warning } = useToast();

  // Selected slot for details modal
  const [selectedSlot, setSelectedSlot] = useState<InstructorSlotResponse | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Selected date for day details drawer/modal in Monthly View
  const [selectedDayDate, setSelectedDayDate] = useState<string | null>(null);
  const [isDayDetailsOpen, setIsDayDetailsOpen] = useState(false);

  // Busy Configuration Modal states
  const [selectedSlotForBusyConfig, setSelectedSlotForBusyConfig] = useState<InstructorSlotResponse | null>(null);
  const [isBusyConfigModalOpen, setIsBusyConfigModalOpen] = useState(false);
  const [busyScope, setBusyScope] = useState<'hour' | 'day' | 'week'>('hour');
  const [busyAction, setBusyAction] = useState<'lock' | 'unlock' | 'swap'>('lock');
  const [receiverId, setReceiverId] = useState<string>('');
  const [swapNote, setSwapNote] = useState<string>('');

  const toggleBusyMutation = useToggleInstructorBusy();
  const toggleBusyBatchMutation = useToggleInstructorBusyBatch();
  const confirmAttendanceMutation = useConfirmAttendance();

  // Emergency Leave Modal state
  const [isEmergencyLeaveModalOpen, setIsEmergencyLeaveModalOpen] = useState(false);
  const [emergencyLeaveTargetSlot, setEmergencyLeaveTargetSlot] = useState<InstructorSlotResponse | null>(null);

  // Swap Schedule Modal states
  const [isSwapModalOpen, setIsSwapModalOpen] = useState(false);
  const [swapTargetDate, setSwapTargetDate] = useState<string>('');
  const [swapTargetSlot, setSwapTargetSlot] = useState<number | undefined>(undefined);

  const { user } = useAuthStore();
  const { data: pendingSwaps = [], refetch: refetchPendingSwaps } = useGetPendingSwapRequests();
  const approveSwapMutation = useApproveSwapRequest();
  const rejectSwapMutation = useRejectSwapRequest();
  const { data: instructors = [], isLoading: isLoadingInstructors } = useGetInstructors();
  const { data: assignmentsMap = {} } = useGetInstructorsWithAssignments();
  const createSwapMutation = useCreateSwapRequest();

  const otherInstructors = useMemo(() => {
    const currentUserId = user?.userId ?? user?.id;
    const currentAssignment = currentUserId ? assignmentsMap[Number(currentUserId)] : undefined;

    return instructors.filter((inst) => {
      const instId = inst.userId ?? inst.id;
      if (!instId || instId === currentUserId) return false;

      // Filter only instructors who are on the same yard and teaching the same course
      if (!currentAssignment) return false;
      const instAssignment = assignmentsMap[Number(instId)];
      if (!instAssignment) return false;

      return (
        instAssignment.locationId === currentAssignment.locationId &&
        instAssignment.courseId === currentAssignment.courseId
      );
    });
  }, [instructors, user, assignmentsMap]);

  useEffect(() => {
    if (!isBusyConfigModalOpen) {
      setReceiverId('');
      setSwapNote('');
    }
  }, [isBusyConfigModalOpen]);

  const { confirmProps, confirm } = useConfirm();
  const [isPendingSwapsModalOpen, setIsPendingSwapsModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [selectedSwapForReject, setSelectedSwapForReject] = useState<number | null>(null);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);

  const receivedSwaps = useMemo(() => pendingSwaps.filter(s => s.receiverId === (user?.userId ?? user?.id)), [pendingSwaps, user]);

  const selectedWeekStatus = useMemo(() => {
    const getMonday = (d: Date) => {
      const dateCopy = new Date(d);
      const day = dateCopy.getDay();
      const diff = dateCopy.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(dateCopy.setDate(diff));
      monday.setHours(0, 0, 0, 0);
      return monday;
    };

    const selectedMonday = getMonday(currentDate);
    const realMonday = getMonday(new Date());
    const diffTime = selectedMonday.getTime() - realMonday.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'today';
    if (diffDays === -7) return 'prev';
    if (diffDays === 7) return 'next';
    return null;
  }, [currentDate]);

  const selectedMonthStatus = useMemo(() => {
    const selectedYear = currentDate.getFullYear();
    const selectedMonth = currentDate.getMonth();

    const now = new Date();
    const realYear = now.getFullYear();
    const realMonth = now.getMonth();

    const diffMonths = (selectedYear - realYear) * 12 + (selectedMonth - realMonth);

    if (diffMonths === 0) return 'today';
    if (diffMonths === -1) return 'prev';
    if (diffMonths === 1) return 'next';
    return null;
  }, [currentDate]);

  // 1. Calculate weekly range dates
  const weekDays = useMemo(() => {
    const currentDay = currentDate.getDay(); // 0: Sunday, 1: Monday...
    const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(currentDate);
    monday.setDate(currentDate.getDate() + distanceToMonday);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dayName = i === 6 ? 'Chủ Nhật' : `Thứ ${i + 2}`;

      // format to YYYY-MM-DD
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const date = String(d.getDate()).padStart(2, '0');
      const fullDateStr = `${year}-${month}-${date}`;
      const dispDate = `${date}/${month}`;

      days.push({
        name: dayName,
        date: dispDate,
        fullDate: fullDateStr,
        weekend: i === 5 || i === 6,
        isToday: d.toDateString() === new Date().toDateString(),
        rawDate: d,
      });
    }
    return days;
  }, [currentDate]);

  const startDateStr = weekDays[0].fullDate;
  const endDateStr = weekDays[6].fullDate;

  // 2. Calculate monthly days
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth(); // 0-indexed

  const monthDays = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const startDayOfWeek = firstDay.getDay(); // 0 is Sunday, 1 is Monday...
    const prefixCount = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

    const prevMonthEnd = new Date(currentYear, currentMonth, 0).getDate();
    const currentMonthEnd = new Date(currentYear, currentMonth + 1, 0).getDate();

    const days = [];

    // Prev month padding
    for (let i = prefixCount - 1; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - 1, prevMonthEnd - i);
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const date = String(d.getDate()).padStart(2, '0');
      days.push({
        date: d,
        dayNum: d.getDate(),
        isCurrentMonth: false,
        dateStr: `${d.getFullYear()}-${m}-${date}`,
        weekend: d.getDay() === 0 || d.getDay() === 6
      });
    }

    // Current month
    for (let i = 1; i <= currentMonthEnd; i++) {
      const d = new Date(currentYear, currentMonth, i);
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const date = String(d.getDate()).padStart(2, '0');
      days.push({
        date: d,
        dayNum: i,
        isCurrentMonth: true,
        dateStr: `${currentYear}-${m}-${date}`,
        weekend: d.getDay() === 0 || d.getDay() === 6
      });
    }

    // Next month padding to make standard 42 grid cells
    const totalCells = 42;
    const nextPadding = totalCells - days.length;
    for (let i = 1; i <= nextPadding; i++) {
      const d = new Date(currentYear, currentMonth + 1, i);
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const date = String(d.getDate()).padStart(2, '0');
      days.push({
        date: d,
        dayNum: i,
        isCurrentMonth: false,
        dateStr: `${d.getFullYear()}-${m}-${date}`,
        weekend: d.getDay() === 0 || d.getDay() === 6
      });
    }

    return days;
  }, [currentYear, currentMonth]);

  // For monthly view, fetch slots from the first day of the grid to the last day of the grid
  const monthStartStr = monthDays[0].dateStr;
  const monthEndStr = monthDays[41].dateStr;

  // Choose start and end dates for API call depending on view mode
  const fetchStart = viewMode === 'week' ? startDateStr : monthStartStr;
  const fetchEnd = viewMode === 'week' ? endDateStr : monthEndStr;

  const { data: slotsResponse, isLoading } = useGetInstructorSlots(fetchStart, fetchEnd);
  const slots = slotsResponse?.result || [];

  // Group slots by date for easy access
  const slotsMap = useMemo(() => {
    const map: Record<string, InstructorSlotResponse[]> = {};
    slots.forEach(slot => {
      if (!map[slot.date]) {
        map[slot.date] = [];
      }
      map[slot.date].push(slot);
    });
    return map;
  }, [slots]);

  // Get summary of slots for a date
  const getDaySummary = (dateStr: string) => {
    const daySlots = slotsMap[dateStr] || [];
    let booked = 0;
    let busy = 0;
    let available = 0;
    let holiday = 0;

    daySlots.forEach(s => {
      if (s.status === 'BOOKED') booked++;
      else if (s.status === 'BUSY') busy++;
      else if (s.status === 'HOLIDAY') holiday++;
      else available++;
    });

    return { booked, busy, available, holiday };
  };

  const morningTimes = useMemo(() => {
    const slot = slots[0];
    const morningShift = slot?.morningShift || '07:00 - 12:00';
    const parts = morningShift.split('-');
    if (parts.length !== 2) return [];
    const startHour = parseInt(parts[0].trim().split(':')[0]);
    const endHour = parseInt(parts[1].trim().split(':')[0]);

    const times = [];
    const numSlots = endHour - startHour;
    for (let i = 0; i < numSlots && i < 6; i++) {
      const hStart = startHour + i;
      const hEnd = startHour + i + 1;
      const pad = (n: number) => String(n).padStart(2, '0');
      times.push({
        num: 1 + i,
        time: `${pad(hStart)}:00 - ${pad(hEnd)}:00`
      });
    }
    return times;
  }, [slots]);

  const afternoonTimes = useMemo(() => {
    const slot = slots[0];
    const afternoonShift = slot?.afternoonShift || '13:00 - 18:00';
    const parts = afternoonShift.split('-');
    if (parts.length !== 2) return [];
    const startHour = parseInt(parts[0].trim().split(':')[0]);
    const endHour = parseInt(parts[1].trim().split(':')[0]);

    const times = [];
    const numSlots = Math.min(endHour - startHour, 5);
    for (let i = 0; i < numSlots; i++) {
      const hStart = startHour + i;
      const hEnd = startHour + i + 1;
      const pad = (n: number) => String(n).padStart(2, '0');
      times.push({
        num: 7 + i,
        time: `${pad(hStart)}:00 - ${pad(hEnd)}:00`
      });
    }
    return times;
  }, [slots]);

  const getSlotTimeStr = (slotNum: number) => {
    const mSlot = morningTimes.find(t => t.num === slotNum);
    if (mSlot) return mSlot.time;
    const aSlot = afternoonTimes.find(t => t.num === slotNum);
    if (aSlot) return aSlot.time;
    return '';
  };

  const getLunchBreakLabel = () => {
    const slot = slots[0];
    const mParts = (slot?.morningShift || '07:00 - 12:00').split('-');
    const aParts = (slot?.afternoonShift || '13:00 - 18:00').split('-');
    const mEnd = mParts[1] ? mParts[1].trim() : '12:00';
    const aStart = aParts[0] ? aParts[0].trim() : '13:00';
    return `NGHỈ TRƯA (${mEnd} - ${aStart})`;
  };

  const getSlotStartEndHours = (slotNum: number) => {
    const slot = slots[0];
    const morningShift = slot?.morningShift || '07:00 - 12:00';
    const afternoonShift = slot?.afternoonShift || '13:00 - 18:00';

    let ms = 7, me = 12;
    try {
      const parts = morningShift.split('-');
      ms = parseInt(parts[0].trim().split(':')[0]);
      me = parseInt(parts[1].trim().split(':')[0]);
    } catch { }

    let as = 13, ae = 18;
    try {
      const parts = afternoonShift.split('-');
      as = parseInt(parts[0].trim().split(':')[0]);
      ae = parseInt(parts[1].trim().split(':')[0]);
    } catch { }

    if (slotNum >= 1 && slotNum <= 6) {
      const start = ms + (slotNum - 1);
      return { start, end: start + 1 };
    } else {
      const start = as + (slotNum - 7);
      return { start, end: start + 1 };
    }
  };

  // Check if slot date/time is in the past
  const isPastSlot = (dateStr: string, slotNum: number) => {
    const now = new Date();
    const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

    if (dateStr < todayStr) return true;
    if (dateStr === todayStr) {
      const { start: startHour } = getSlotStartEndHours(slotNum);
      return now.getHours() >= startHour;
    }
    return false;
  };

  // Check if slot has ended
  const isSlotEnded = (dateStr: string, slotNum: number) => {
    const now = new Date();
    const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

    if (dateStr < todayStr) return true;
    if (dateStr > todayStr) return false;

    const { end: endHour } = getSlotStartEndHours(slotNum);
    const slotEndTime = new Date(now);
    slotEndTime.setHours(endHour, 0, 0, 0);
    return now.getTime() >= slotEndTime.getTime();
  };

  // Check if slot has started (used to enable attendance confirmation)
  const hasSlotStarted = (dateStr: string, slotNum: number) => {
    const now = new Date();
    const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

    if (dateStr < todayStr) return true;
    if (dateStr > todayStr) return false;

    const { start: startHour } = getSlotStartEndHours(slotNum);
    const slotStartTime = new Date(now);
    slotStartTime.setHours(startHour, 0, 0, 0);
    return now.getTime() >= slotStartTime.getTime();
  };

  const conflictedBookings = useMemo(() => {
    if (!selectedSlotForBusyConfig) return [];
    if (busyAction !== 'lock') return [];

    return slots.filter(s => {
      if (s.status !== 'BOOKED') return false;

      if (busyScope === 'hour') {
        return s.date === selectedSlotForBusyConfig.date && s.timeSlot === selectedSlotForBusyConfig.timeSlot;
      }

      if (busyScope === 'day') {
        return s.date === selectedSlotForBusyConfig.date;
      }

      if (busyScope === 'week') {
        const getMonday = (dStr: string) => {
          const parts = dStr.split('-');
          const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
          const day = d.getDay();
          const diff = d.getDate() - day + (day === 0 ? -6 : 1);
          const monday = new Date(d.setDate(diff));
          monday.setHours(0, 0, 0, 0);
          return monday.getTime();
        };

        return getMonday(s.date) === getMonday(selectedSlotForBusyConfig.date);
      }

      return false;
    });
  }, [selectedSlotForBusyConfig, busyScope, busyAction, slots]);

  // Saturday 18:30 deadline lock check for next week schedule
  const isSlotLockedForLecturer = (dateStr: string) => {
    return false;
  };

  const handleBusyConfigConfirm = () => {
    if (!selectedSlotForBusyConfig) return;

    if (busyAction === 'swap') {
      if (!receiverId) {
        warning('Vui lòng chọn giảng viên muốn đổi lịch');
        return;
      }

      const swapType = busyScope === 'hour' ? 'SLOT' : busyScope === 'day' ? 'DAY' : 'WEEK';

      createSwapMutation.mutate(
        {
          receiverId: Number(receiverId),
          swapType,
          targetDate: selectedSlotForBusyConfig.date,
          timeSlot: swapType === 'SLOT' ? selectedSlotForBusyConfig.timeSlot : undefined,
          note: swapNote.trim() || undefined,
        },
        {
          onSuccess: () => {
            setIsBusyConfigModalOpen(false);
          },
        }
      );
    } else {
      toggleBusyBatchMutation.mutate(
        {
          date: selectedSlotForBusyConfig.date,
          timeSlot: selectedSlotForBusyConfig.timeSlot,
          scope: busyScope.toUpperCase(),
          action: busyAction.toUpperCase(),
        },
        {
          onSuccess: () => {
            setIsBusyConfigModalOpen(false);
          },
        }
      );
    }
  };

  const handleCellClick = (slot: InstructorSlotResponse) => {
    if (slot.status === 'HOLIDAY') return;

    if (isPastSlot(slot.date, slot.timeSlot)) {
      // Past slots are read-only
      if (slot.status === 'BOOKED') {
        setSelectedSlot(slot);
        setIsDetailModalOpen(true);
      }
      return;
    }

    if (slot.status === 'BOOKED') {
      setSelectedSlot(slot);
      setIsDetailModalOpen(true);
    } else {
      if (isSlotLockedForLecturer(slot.date)) {
        warning('Lịch học của tuần này/tuần sau đã được khóa sau 18h30 Thứ Bảy. Bạn không thể thay đổi lịch bận/trống.');
        return;
      }
      setSelectedSlotForBusyConfig(slot);
      setBusyScope('hour');
      setBusyAction(slot.status === 'BUSY' ? 'unlock' : 'lock');
      setIsBusyConfigModalOpen(true);
    }
  };

  const handleNavigate = (direction: 'prev' | 'next' | 'today') => {
    const nextDate = new Date(currentDate);
    if (direction === 'today') {
      setCurrentDate(new Date());
    } else {
      const step = viewMode === 'week' ? 7 : 30;
      nextDate.setDate(currentDate.getDate() + (direction === 'prev' ? -step : step));
      setCurrentDate(nextDate);
    }
  };

  // Click a month day
  const handleMonthDayClick = (dateStr: string) => {
    setSelectedDayDate(dateStr);
    setIsDayDetailsOpen(true);
  };

  const selectedDaySlots = useMemo(() => {
    if (!selectedDayDate) return [];
    return slotsMap[selectedDayDate] || Array.from({ length: 11 }, (_, i) => ({
      date: selectedDayDate,
      timeSlot: i + 1,
      status: 'AVAILABLE' as const
    }));
  }, [selectedDayDate, slotsMap]);

  const currentMonthLabel = useMemo(() => {
    const months = [
      'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
      'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ];
    return `${months[currentMonth]} / ${currentYear}`;
  }, [currentMonth, currentYear]);

  const renderWeekSlotCell = (dayDateStr: string, slotNum: number, timeStr: string) => {
    const daySlots = slotsMap[dayDateStr] || [];
    const slot = daySlots.find(s => s.timeSlot === slotNum) || {
      date: dayDateStr,
      timeSlot: slotNum,
      status: 'AVAILABLE'
    };

    const past = isPastSlot(dayDateStr, slotNum);

    if (slot.status === 'HOLIDAY') {
      return (
        <div className={`w-full h-full min-h-[64px] p-2 flex flex-col items-center justify-center border rounded-xl text-xs text-center select-none opacity-80 cursor-not-allowed ${past
          ? 'bg-neutral-100/80 border-neutral-300 text-neutral-400'
          : 'bg-amber-50/70 border-amber-200 text-amber-700 font-medium'
          }`}>
          Nghỉ lễ {past && "(Đã qua)"}
        </div>
      );
    }

    if (slot.status === 'BOOKED') {
      const isPresent = slot.attendanceStatus === 'PRESENT' || slot.bookingStatus === 'COMPLETED';
      const isAbsent = slot.attendanceStatus === 'ABSENT' || slot.bookingStatus === 'NO_SHOW';
      const isLate = slot.lateMinutes && slot.lateMinutes > 0;

      let bgClass = 'bg-primary-container border-indigo-300 text-indigo-800 hover:bg-indigo-100 hover:border-indigo-400';
      let iconColor = 'text-primary';
      let label = slot.learnerName;

      if (isPresent) {
        bgClass = 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100 hover:border-emerald-400';
        iconColor = 'text-emerald-600';
        label = `Đã học: ${slot.learnerName}`;
      } else if (isAbsent) {
        bgClass = 'bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100 hover:border-rose-400';
        iconColor = 'text-rose-600';
        label = `Vắng: ${slot.learnerName}`;
      } else if (slot.bookingStatus === 'PENDING_CANCEL') {
        bgClass = 'bg-orange-50 border-orange-300 text-orange-850 hover:bg-orange-100 hover:border-orange-400';
        iconColor = 'text-orange-600';
        label = `Y/C Hủy: ${slot.learnerName}`;
      } else if (isLate && !past) {
        bgClass = 'bg-amber-50 border-amber-300 text-amber-850 hover:bg-amber-100 hover:border-amber-400';
        iconColor = 'text-amber-600';
      } else if (past) {
        bgClass = 'bg-neutral-100 border-neutral-300 text-neutral-500 hover:bg-neutral-200';
        iconColor = 'text-neutral-400';
      }

      return (
        <div
          onClick={() => handleCellClick(slot)}
          className={`w-full h-full min-h-[64px] p-2 flex flex-col items-center justify-center border rounded-xl text-center cursor-pointer transition-all hover:scale-[1.02] shadow-md ${bgClass}`}
        >
          <span className="font-bold text-[13px] line-clamp-1">{label}</span>
          <div className="flex items-center justify-center gap-1 mt-0.5">
            <span className="text-[10px] opacity-90 line-clamp-1">
              {isLate && !isPresent && !isAbsent && !past ? `Muộn ${slot.lateMinutes}p` : slot.learnerPhone}
            </span>
          </div>
        </div>
      );
    }

    if (past) {
      if (slot.status === 'BUSY') {
        return (
          <div className="w-full h-full min-h-[64px] p-2 flex flex-col items-center justify-center border border-neutral-200 bg-neutral-50 text-neutral-400 rounded-xl text-center font-semibold text-xs select-none">
            <span>Quá hạn (Bận)</span>
          </div>
        );
      }
      // AVAILABLE
      return (
        <div className="w-full h-full min-h-[64px] p-2 flex flex-col items-center justify-center border border-dashed border-neutral-200 bg-neutral-50/50 text-neutral-400 rounded-xl text-center font-medium text-xs select-none">
          <span>Quá hạn</span>
        </div>
      );
    }

    const locked = isSlotLockedForLecturer(dayDateStr);

    if (slot.status === 'BUSY') {
      if (locked) {
        return (
          <button
            onClick={() => handleCellClick(slot)}
            className="w-full h-full min-h-[64px] p-2 flex flex-col items-center justify-center border rounded-xl text-center font-semibold text-xs bg-rose-50/80 border-rose-200 text-rose-500 select-none shadow-md relative cursor-pointer"
          >
            <span>Bận cá nhân</span>
            <span className="text-[9px] opacity-75 mt-0.5">(Đã khóa)</span>
          </button>
        );
      }
      return (
        <button
          disabled={toggleBusyMutation.isPending}
          onClick={() => handleCellClick(slot)}
          className="w-full h-full min-h-[64px] p-2 flex flex-col items-center justify-center border rounded-xl text-center font-semibold text-xs transition-all hover:scale-[1.02] bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100/80 cursor-pointer shadow-md"
        >
          <span>Bận cá nhân</span>
        </button>
      );
    }

    // AVAILABLE
    if (locked) {
      return (
        <button
          onClick={() => handleCellClick(slot)}
          className="w-full h-full min-h-[64px] p-2 flex flex-col items-center justify-center border border-dashed rounded-xl text-center font-medium text-xs bg-neutral-50/50 border-neutral-200 text-neutral-400 cursor-pointer"
        >
          <span className="text-[9px] opacity-75 mt-0.5">(Đã khóa)</span>
        </button>
      );
    }
    return (
      <button
        disabled={toggleBusyMutation.isPending}
        onClick={() => handleCellClick(slot)}
        className="w-full h-full min-h-[64px] p-2 flex flex-col items-center justify-center border border-dashed rounded-xl text-center font-medium text-xs transition-all hover:scale-[1.02] bg-sky-50/50 border-sky-300 text-sky-700 hover:bg-sky-100/50 hover:border-sky-400 cursor-pointer"
      >
        <span>Sẵn sàng</span>
      </button>
    );
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 py-8 pb-32">
      {/* Header */}
      <header className="flex flex-col gap-4 mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-primary tracking-tight">Quản lý Lịch cá nhân</h1>
            <p className="text-on-surface-variant mt-1 text-sm md:text-base">
              Theo dõi lịch giảng dạy thực hành lái xe, khóa nhanh ca rảnh hoặc mở lại lịch làm việc.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start flex-wrap">
            <button
              onClick={() => {
                refetchPendingSwaps();
                setIsPendingSwapsModalOpen(true);
              }}
              className={`px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 border cursor-pointer transition-all ${receivedSwaps.length > 0
                ? 'bg-rose-50 border-rose-350 text-rose-700 hover:bg-rose-100 shadow-md animate-pulse'
                : 'bg-surface border-neutral-350 text-neutral-600 hover:bg-neutral-50'
                }`}
            >
              <span>Yêu cầu đổi lịch</span>
              {receivedSwaps.length > 0 && (
                <span className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-[10px] font-bold">
                  {receivedSwaps.length}
                </span>
              )}
            </button>

            <div className="flex bg-surface-container-low p-1.5 rounded-xl border border-surface-variant">
              <button
                onClick={() => setViewMode('week')}
                className={`px-5 py-2 rounded-lg font-bold text-sm transition-all flex items-center gap-2 ${viewMode === 'week'
                  ? 'bg-surface text-primary shadow-md'
                  : 'text-on-surface-variant hover:text-on-surface'
                  }`}
              >
                Lịch Tuần
              </button>
              <button
                onClick={() => setViewMode('month')}
                className={`px-5 py-2 rounded-lg font-bold text-sm transition-all flex items-center gap-2 ${viewMode === 'month'
                  ? 'bg-surface text-primary shadow-md'
                  : 'text-on-surface-variant hover:text-on-surface'
                  }`}
              >
                Lịch Tháng
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-surface p-4 rounded-xl border border-surface-variant shadow-md mb-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {viewMode === 'week' ? (
            <>
              <button
                onClick={() => handleNavigate('prev')}
                className={`px-6 py-2 rounded-full border-2 border-primary font-bold text-sm flex-shrink-0 transition-all ${selectedWeekStatus === 'prev' ? 'bg-primary-fixed text-primary' : 'text-primary hover:bg-primary/5'
                  }`}
              >
                Tuần trước
              </button>
              <button
                onClick={() => handleNavigate('today')}
                className={`px-6 py-2 rounded-full border-2 border-primary font-bold text-sm flex-shrink-0 transition-all ${selectedWeekStatus === 'today' ? 'bg-primary-fixed text-primary' : 'text-primary hover:bg-primary/5'
                  }`}
              >
                Hiện tại
              </button>
              <button
                onClick={() => handleNavigate('next')}
                className={`px-6 py-2 rounded-full border-2 border-primary font-bold text-sm flex-shrink-0 transition-all ${selectedWeekStatus === 'next' ? 'bg-primary-fixed text-primary' : 'text-primary hover:bg-primary/5'
                  }`}
              >
                Tuần sau
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => handleNavigate('prev')}
                className={`px-6 py-2 rounded-full border-2 border-primary font-bold text-sm flex-shrink-0 transition-all ${selectedMonthStatus === 'prev' ? 'bg-primary-fixed text-primary' : 'text-primary hover:bg-primary/5'
                  }`}
              >
                Tháng trước
              </button>
              <button
                onClick={() => handleNavigate('today')}
                className={`px-6 py-2 rounded-full border-2 border-primary font-bold text-sm flex-shrink-0 transition-all ${selectedMonthStatus === 'today' ? 'bg-primary-fixed text-primary' : 'text-primary hover:bg-primary/5'
                  }`}
              >
                Hiện tại
              </button>
              <button
                onClick={() => handleNavigate('next')}
                className={`px-6 py-2 rounded-full border-2 border-primary font-bold text-sm flex-shrink-0 transition-all ${selectedMonthStatus === 'next' ? 'bg-primary-fixed text-primary' : 'text-primary hover:bg-primary/5'
                  }`}
              >
                Tháng sau
              </button>
            </>
          )}
        </div>
      </div>

      {/* Legend Block */}
      <div className="flex flex-wrap gap-6 bg-surface-container-lowest p-4 rounded-xl border border-surface-variant shadow-md mb-8 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-sky-50 border border-sky-300"></div>
          <span className="font-semibold text-sky-800">Sẵn sàng (Trống)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-primary-container border border-indigo-300"></div>
          <span className="font-semibold text-indigo-800">Chưa học (Đã đặt)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-emerald-50 border border-emerald-300"></div>
          <span className="font-semibold text-emerald-800">Đã học (Có mặt)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-rose-50 border border-rose-300"></div>
          <span className="font-semibold text-rose-800">Vắng học / Ca bận</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-amber-50/70 border border-amber-200"></div>
          <span className="font-semibold text-amber-800">Nghỉ lễ hệ thống</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-neutral-100 border border-neutral-300"></div>
          <span className="font-semibold text-neutral-500">Ca học đã qua</span>
        </div>
      </div>

      {/* Loading Wrapper */}
      {isLoading ? (
        <div className="w-full min-h-[400px] flex items-center justify-center bg-surface rounded-xl border border-surface-variant shadow-md">
          <div className="flex flex-col items-center gap-3">
            <LoadingSpinner size="lg" />
            <p className="text-on-surface-variant font-medium text-sm">Đang tải lịch của bạn...</p>
          </div>
        </div>
      ) : (
        <>
          {/* -------------------- WEEKLY VIEW -------------------- */}
          {viewMode === 'week' && (
            <div className="bg-surface rounded-2xl border border-surface-variant overflow-hidden shadow-md">
              <div className="overflow-x-auto custom-scrollbar">
                <div className="min-w-[1000px]">
                  {/* Calendar Grid Header */}
                  <div className="grid grid-cols-[110px_repeat(7,1fr)] border-b border-surface-variant bg-surface-container/20">
                    <div className="p-4 flex items-center justify-center border-r border-surface-variant font-bold text-xs uppercase text-on-surface-variant bg-surface-container/40">
                      Ca học / Giờ
                    </div>
                    {weekDays.map((day, idx) => (
                      <div
                        key={idx}
                        className={`p-3 flex flex-col items-center border-r border-surface-variant transition-colors ${day.isToday ? 'bg-primary-container/10' : ''
                          } ${day.weekend ? 'bg-error-container/5' : ''}`}
                      >
                        <span className={`text-xs font-bold ${day.isToday ? 'text-primary' : (day.weekend ? 'text-rose-600' : 'text-on-surface-variant')
                          }`}>
                          {day.name}
                        </span>
                        <span className={`text-lg font-extrabold ${day.isToday ? 'text-primary' : 'text-on-surface'}`}>
                          {day.date}
                        </span>
                        {day.isToday && (
                          <span className="mt-1 px-2 py-0.5 rounded-full bg-primary text-white text-[9px] font-bold uppercase tracking-wider">
                            Hôm nay
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Morning Slots */}
                  <div className="divide-y divide-surface-variant bg-surface">
                    {morningTimes.map((t) => (
                      <div key={t.num} className="grid grid-cols-[110px_repeat(7,1fr)] items-stretch">
                        <div className="p-3 flex flex-col items-center justify-center border-r border-surface-variant bg-surface-container/10 text-on-surface">
                          <span className="text-xs font-extrabold">Ca {t.num}</span>
                          <span className="text-[10px] text-on-surface-variant font-medium mt-0.5">{t.time}</span>
                        </div>
                        {weekDays.map((day, idx) => (
                          <div key={idx} className="p-2 border-r border-surface-variant flex items-center justify-center">
                            {renderWeekSlotCell(day.fullDate, t.num, t.time)}
                          </div>
                        ))}
                      </div>
                    ))}

                    {/* Lunch Break Bar */}
                    <div className="grid grid-cols-[110px_repeat(7,1fr)] bg-amber-50/20 border-y border-surface-variant">
                      <div className="p-2 border-r border-surface-variant bg-surface-container/15"></div>
                      <div className="col-span-7 flex items-center justify-center py-2.5 font-semibold text-xs text-amber-800 tracking-wide bg-amber-50/10 select-none">
                        {getLunchBreakLabel()}
                      </div>
                    </div>

                    {/* Afternoon Slots */}
                    {afternoonTimes.map((t) => (
                      <div key={t.num} className="grid grid-cols-[110px_repeat(7,1fr)] items-stretch">
                        <div className="p-3 flex flex-col items-center justify-center border-r border-surface-variant bg-surface-container/10 text-on-surface">
                          <span className="text-xs font-extrabold">Ca {t.num}</span>
                          <span className="text-[10px] text-on-surface-variant font-medium mt-0.5">{t.time}</span>
                        </div>
                        {weekDays.map((day, idx) => (
                          <div key={idx} className="p-2 border-r border-surface-variant flex items-center justify-center">
                            {renderWeekSlotCell(day.fullDate, t.num, t.time)}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* -------------------- MONTHLY VIEW -------------------- */}
          {viewMode === 'month' && (
            <div className="bg-surface rounded-2xl border border-surface-variant overflow-hidden shadow-md">
              {/* Monthly Calendar Grid Header */}
              <div className="grid grid-cols-7 border-b border-surface-variant bg-surface-container/20 text-center font-bold text-xs uppercase text-on-surface-variant py-3">
                <div>Thứ 2</div>
                <div>Thứ 3</div>
                <div>Thứ 4</div>
                <div>Thứ 5</div>
                <div>Thứ 6</div>
                <div className="text-rose-600">Thứ 7</div>
                <div className="text-rose-600">Chủ Nhật</div>
              </div>

              {/* Monthly Cells */}
              <div className="grid grid-cols-7 divide-x divide-y divide-surface-variant border-b border-surface-variant bg-surface-container-lowest">
                {monthDays.map((day, idx) => {
                  const summary = getDaySummary(day.dateStr);
                  const hasHoliday = summary.holiday > 0;
                  const isToday = day.date.toDateString() === new Date().toDateString();

                  return (
                    <div
                      key={idx}
                      onClick={() => handleMonthDayClick(day.dateStr)}
                      className={`min-h-[110px] p-3 flex flex-col justify-between cursor-pointer transition-all hover:bg-surface-container-lowest/80 relative group ${day.isCurrentMonth ? 'text-on-surface' : 'text-on-surface-variant/40 bg-neutral-50/20'
                        } ${isToday ? 'bg-primary-container/5' : ''}`}
                    >
                      {/* Day Label Header */}
                      <div className="flex justify-between items-start">
                        <span className={`text-sm font-extrabold w-6 h-6 flex items-center justify-center rounded-full ${isToday
                          ? 'bg-primary text-white shadow-md'
                          : (day.weekend ? 'text-rose-600' : '')
                          }`}>
                          {day.dayNum}
                        </span>

                        {isToday && (
                          <span className="text-[9px] font-bold text-primary bg-primary-container px-1.5 py-0.5 rounded uppercase">
                            Nay
                          </span>
                        )}
                      </div>

                      {/* Summary Badges */}
                      <div className="space-y-1 mt-2">
                        {hasHoliday ? (
                          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-bold leading-none">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                            Nghỉ lễ
                          </div>
                        ) : (
                          <>
                            {summary.booked > 0 && (
                              <div className="flex items-center justify-between px-2 py-0.5 rounded bg-emerald-50 border border-emerald-100 text-emerald-800 text-[10px] font-bold leading-none">
                                <span className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                  Đặt
                                </span>
                                <span>{summary.booked}</span>
                              </div>
                            )}
                            {summary.busy > 0 && (
                              <div className="flex items-center justify-between px-2 py-0.5 rounded bg-rose-50 border border-rose-100 text-rose-800 text-[10px] font-bold leading-none">
                                <span className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                                  Bận
                                </span>
                                <span>{summary.busy}</span>
                              </div>
                            )}
                            {summary.available > 0 && (
                              <div className="flex items-center justify-between px-2 py-0.5 rounded bg-sky-50 border border-sky-100 text-sky-800 text-[10px] font-bold leading-none">
                                <span className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
                                  Trống
                                </span>
                                <span>{summary.available}</span>
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      {/* Hover overlay ring */}
                      <div className="absolute inset-0 border-2 border-transparent group-hover:border-primary/20 pointer-events-none rounded-sm transition-all"></div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* -------------------- DETAIL BOOKING MODAL -------------------- */}
      <Modal
        open={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title="Thông tin chi tiết ca học"
        size="md"
      >
        {selectedSlot && (
          <div className="py-4 space-y-4">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-lg shadow-inner">
                {selectedSlot.learnerName?.charAt(0).toUpperCase() || 'H'}
              </div>
              <div>
                <h4 className="text-base font-extrabold text-emerald-900">{selectedSlot.learnerName}</h4>
                <p className="text-xs text-emerald-700/80 font-medium">Học viên thực hành lái xe</p>
              </div>
            </div>

            {selectedSlot.lateMinutes && selectedSlot.lateMinutes > 0 ? (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col gap-1 text-xs shadow-md">
                <div className="flex items-center gap-2 text-amber-700 font-bold">
                  <span>Bạn đã báo muộn ca học này {selectedSlot.lateMinutes} phút</span>
                </div>
                {selectedSlot.lateReason && (
                  <p className="text-amber-800/85 font-medium mt-1 pl-6">Lý do: {selectedSlot.lateReason}</p>
                )}
              </div>
            ) : null}

            <div className="divide-y divide-surface-variant/40 bg-surface-container-lowest rounded-xl border border-surface-variant p-4 space-y-3">
              <div className="flex justify-between items-center py-1.5">
                <span className="text-on-surface-variant font-medium text-sm flex items-center gap-2">
                  Ngày học
                </span>
                <span className="text-on-surface font-extrabold text-sm">{selectedSlot.date}</span>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span className="text-on-surface-variant font-medium text-sm flex items-center gap-2">
                  Ca &amp; Khung giờ
                </span>
                <span className="text-on-surface font-extrabold text-sm">
                  Ca {selectedSlot.timeSlot} ({getSlotTimeStr(selectedSlot.timeSlot)})
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span className="text-on-surface-variant font-medium text-sm flex items-center gap-2">
                  Số điện thoại
                </span>
                <a
                  href={`tel:${selectedSlot.learnerPhone}`}
                  className="text-primary font-extrabold text-sm hover:underline flex items-center gap-1"
                >
                  {selectedSlot.learnerPhone}
                </a>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span className="text-on-surface-variant font-medium text-sm flex items-center gap-2">
                  Trạng thái
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${selectedSlot.bookingStatus === 'BOOKED'
                  ? 'bg-indigo-100 text-indigo-800'
                  : selectedSlot.bookingStatus === 'PENDING_CANCEL'
                    ? 'bg-orange-100 text-orange-850'
                    : 'bg-emerald-100 text-emerald-800'
                  }`}>
                  {selectedSlot.bookingStatus === 'BOOKED' && 'Đã đặt'}
                  {selectedSlot.bookingStatus === 'PENDING_CANCEL' && 'Đang chờ hủy'}
                  {selectedSlot.bookingStatus === 'COMPLETED' && 'Đã hoàn thành'}
                  {selectedSlot.bookingStatus === 'NO_SHOW' && 'Vắng mặt'}
                  {!['BOOKED', 'PENDING_CANCEL', 'COMPLETED', 'NO_SHOW'].includes(selectedSlot.bookingStatus || '') && selectedSlot.bookingStatus}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span className="text-on-surface-variant font-medium text-sm flex items-center gap-2">
                  Điểm danh
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${selectedSlot.attendanceStatus === 'PRESENT' || selectedSlot.bookingStatus === 'COMPLETED'
                  ? 'bg-emerald-100 text-emerald-800'
                  : selectedSlot.attendanceStatus === 'ABSENT' || selectedSlot.bookingStatus === 'NO_SHOW'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-neutral-100 text-neutral-800'
                  }`}>
                  {selectedSlot.attendanceStatus === 'PRESENT' || selectedSlot.bookingStatus === 'COMPLETED'
                    ? 'Đã học (Có mặt)'
                    : selectedSlot.attendanceStatus === 'ABSENT' || selectedSlot.bookingStatus === 'NO_SHOW'
                      ? 'Vắng mặt'
                      : 'Chưa điểm danh'}
                </span>
              </div>
            </div>

            {/* ---- VEHICLE TYPE REQUEST SECTION (chỉ hiện khi COMPLETED) ---- */}
            {selectedSlot.bookingStatus === 'COMPLETED' && selectedSlot.bookingId && (
              <VehicleTypeSection bookingId={selectedSlot.bookingId} />
            )}

            <div className="pt-2 flex gap-2">
              {['BOOKED', 'NO_SHOW', 'PENDING_CANCEL', 'COMPLETED'].includes(selectedSlot.bookingStatus || '') &&
                hasSlotStarted(selectedSlot.date, selectedSlot.timeSlot) && (
                  <>
                    {selectedSlot.bookingStatus !== 'COMPLETED' && (
                      <Button
                        variant="primary"
                        className="w-full py-2.5 font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                        loading={confirmAttendanceMutation.isPending}
                        onClick={() => {
                          confirmAttendanceMutation.mutate({ bookingId: selectedSlot.bookingId!, status: 'PRESENT' }, {
                            onSuccess: () => {
                              setIsDetailModalOpen(false);
                            }
                          });
                        }}
                      >
                        {selectedSlot.bookingStatus === 'NO_SHOW' ? 'Điểm danh lại: Có mặt' : 'Điểm danh: Có mặt'}
                      </Button>
                    )}
                    {selectedSlot.bookingStatus !== 'NO_SHOW' && (
                      <Button
                        variant="error"
                        className="w-full py-2.5 font-bold bg-rose-600 hover:bg-rose-700 text-white border-none"
                        loading={confirmAttendanceMutation.isPending}
                        onClick={() => {
                          confirmAttendanceMutation.mutate({ bookingId: selectedSlot.bookingId!, status: 'ABSENT' }, {
                            onSuccess: () => {
                              setIsDetailModalOpen(false);
                            }
                          });
                        }}
                      >
                        {selectedSlot.bookingStatus === 'COMPLETED' ? 'Điểm danh lại: Vắng mặt' : 'Điểm danh: Vắng mặt'}
                      </Button>
                    )}
                  </>
                )}
              {(selectedSlot.bookingStatus === 'BOOKED' || selectedSlot.bookingStatus === 'PENDING_CANCEL') && !isSlotEnded(selectedSlot.date, selectedSlot.timeSlot) && (
                <Button
                  variant="error"
                  className="w-full py-2.5 font-bold bg-rose-600 hover:bg-rose-700 text-white border-none"
                  loading={toggleBusyMutation.isPending}
                  onClick={() => {
                    setEmergencyLeaveTargetSlot(selectedSlot);
                    setIsDetailModalOpen(false);
                    setIsEmergencyLeaveModalOpen(true);
                  }}
                >
                  Báo bận khẩn cấp
                </Button>
              )}
              {!isSlotEnded(selectedSlot.date, selectedSlot.timeSlot) && (
                <Button
                  variant="outline"
                  className="w-full py-2.5 font-bold border-indigo-500 text-on-primary-container hover:bg-primary-container"
                  onClick={() => {
                    setIsDetailModalOpen(false);
                    setSwapTargetDate(selectedSlot.date);
                    setSwapTargetSlot(selectedSlot.timeSlot);
                    setIsSwapModalOpen(true);
                  }}
                >
                  Yêu cầu đổi lịch
                </Button>
              )}
              <Button
                variant="outline"
                className="w-full py-2.5 font-bold"
                onClick={() => setIsDetailModalOpen(false)}
              >
                Đóng hộp thoại
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* -------------------- EMERGENCY LEAVE MODAL -------------------- */}
      <EmergencyLeaveModal
        isOpen={isEmergencyLeaveModalOpen}
        onClose={() => {
          setIsEmergencyLeaveModalOpen(false);
          setEmergencyLeaveTargetSlot(null);
        }}
        onConfirm={(reason, evidenceUrl) => {
          if (!emergencyLeaveTargetSlot) return;
          toggleBusyMutation.mutate(
            {
              date: emergencyLeaveTargetSlot.date,
              timeSlot: emergencyLeaveTargetSlot.timeSlot,
              reason,
              evidenceUrl,
            },
            {
              onSuccess: () => {
                setIsEmergencyLeaveModalOpen(false);
                setEmergencyLeaveTargetSlot(null);
              },
            }
          );
        }}
        isLoading={toggleBusyMutation.isPending}
        slotInfo={emergencyLeaveTargetSlot ? {
          date: emergencyLeaveTargetSlot.date,
          timeSlot: emergencyLeaveTargetSlot.timeSlot,
          learnerName: emergencyLeaveTargetSlot.learnerName,
        } : undefined}
      />

      {/* -------------------- MONTH DAY DETAIL MODAL/DRAWER -------------------- */}
      <Modal
        open={isDayDetailsOpen}
        onClose={() => setIsDayDetailsOpen(false)}
        title={`Chi tiết ca học ngày: ${selectedDayDate ? selectedDayDate.split('-').reverse().join('/') : ''}`}
        size="lg"
      >
        <div className="py-4 space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          <div className="grid gap-3">
            {selectedDaySlots.map((slot) => {
              const past = isPastSlot(slot.date, slot.timeSlot);
              const locked = isSlotLockedForLecturer(slot.date);
              const timeStr = getSlotTimeStr(slot.timeSlot);

              return (
                <div
                  key={slot.timeSlot}
                  className="flex items-center justify-between border border-surface-variant p-3.5 rounded-xl bg-surface-container-lowest/50 hover:bg-surface-container-lowest transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col items-center justify-center bg-surface-container border border-surface-variant rounded-xl w-16 h-12">
                      <span className="text-xs font-extrabold text-on-surface">Ca {slot.timeSlot}</span>
                      <span className="text-[9px] text-on-surface-variant font-medium leading-none mt-0.5">{timeStr}</span>
                    </div>

                    <div>
                      {slot.status === 'HOLIDAY' && (
                        <span className={`px-2 py-0.5 rounded text-xs font-bold flex items-center gap-1 select-none ${past ? 'bg-neutral-100 border border-neutral-200 text-neutral-400' : 'bg-amber-50 border border-amber-200 text-amber-700'
                          }`}>
                          Nghỉ lễ hệ thống {past && '(Đã qua)'}
                        </span>
                      )}
                      {slot.status === 'AVAILABLE' && (
                        <span className={`px-2 py-0.5 rounded text-xs font-bold flex items-center gap-1 select-none ${past ? 'bg-neutral-100 border border-neutral-200 text-neutral-400'
                          : (locked ? 'bg-sky-50/50 border border-sky-200/50 text-sky-600/85' : 'bg-sky-50 border border-sky-200 text-sky-700')
                          }`}>
                          {past ? 'Quá hạn' : (locked ? 'Sẵn sàng tuyển học viên (Đã khóa)' : 'Sẵn sàng tuyển học viên')}
                        </span>
                      )}
                      {slot.status === 'BUSY' && (
                        <span className={`px-2 py-0.5 rounded text-xs font-bold flex items-center gap-1 select-none ${past ? 'bg-neutral-100 border border-neutral-200 text-neutral-400'
                          : (locked ? 'bg-rose-50/50 border border-rose-200/50 text-rose-500/85' : 'bg-rose-50 border border-rose-200 text-rose-700')
                          }`}>
                          {past ? 'Quá hạn (Bận)' : (locked ? 'Đã chặn ca (Đã khóa)' : 'Đã chặn ca (Bận)')}
                        </span>
                      )}
                      {slot.status === 'BOOKED' && (
                        <div className="space-y-0.5">
                          <span className={`px-2 py-0.5 rounded text-xs font-bold flex items-center gap-1 self-start w-fit select-none ${slot.attendanceStatus === 'PRESENT' || slot.bookingStatus === 'COMPLETED'
                            ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                            : slot.attendanceStatus === 'ABSENT' || slot.bookingStatus === 'NO_SHOW'
                              ? 'bg-rose-50 border border-rose-200 text-rose-800'
                              : slot.bookingStatus === 'PENDING_CANCEL'
                                ? 'bg-orange-50 border border-orange-200 text-orange-850'
                                : slot.lateMinutes && slot.lateMinutes > 0 && !past
                                  ? 'bg-amber-50 border border-amber-300 text-amber-800'
                                  : 'bg-primary-container border border-indigo-200 text-indigo-800'
                            }`}>
                            {slot.attendanceStatus === 'PRESENT' || slot.bookingStatus === 'COMPLETED'
                              ? `Đã dạy: ${slot.learnerName}`
                              : slot.attendanceStatus === 'ABSENT' || slot.bookingStatus === 'NO_SHOW'
                                ? `Vắng học: ${slot.learnerName}`
                                : slot.bookingStatus === 'PENDING_CANCEL'
                                  ? `Y/C Hủy: ${slot.learnerName}`
                                  : slot.lateMinutes && slot.lateMinutes > 0 && !past
                                    ? `Muộn ${slot.lateMinutes}p: ${slot.learnerName}`
                                    : `Đã đặt: ${slot.learnerName}`}
                          </span>
                          <p className="text-[10px] text-on-surface-variant/80 font-medium px-2">
                            SĐT: {slot.learnerPhone} {slot.lateMinutes && slot.lateMinutes > 0 && !past && slot.lateReason && `(Lý do: ${slot.lateReason})`}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {slot.status === 'BOOKED' && (
                      <>
                        {['BOOKED', 'NO_SHOW', 'PENDING_CANCEL', 'COMPLETED'].includes(slot.bookingStatus || '') &&
                          hasSlotStarted(slot.date, slot.timeSlot) && (
                            <>
                              {slot.bookingStatus !== 'COMPLETED' && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  loading={confirmAttendanceMutation.isPending && selectedSlot?.bookingId === slot.bookingId}
                                  onClick={() => {
                                    setSelectedSlot(slot);
                                    confirmAttendanceMutation.mutate({ bookingId: slot.bookingId!, status: 'PRESENT' });
                                  }}
                                  className="py-1 font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                  {slot.bookingStatus === 'NO_SHOW' ? 'Lại: Có mặt' : 'Có mặt'}
                                </Button>
                              )}
                              {slot.bookingStatus !== 'NO_SHOW' && (
                                <Button
                                  variant="error"
                                  size="sm"
                                  loading={confirmAttendanceMutation.isPending && selectedSlot?.bookingId === slot.bookingId}
                                  onClick={() => {
                                    setSelectedSlot(slot);
                                    confirmAttendanceMutation.mutate({ bookingId: slot.bookingId!, status: 'ABSENT' });
                                  }}
                                  className="py-1 font-bold text-xs bg-rose-600 hover:bg-rose-700 text-white border-none"
                                >
                                  {slot.bookingStatus === 'COMPLETED' ? 'Lại: Vắng' : 'Vắng'}
                                </Button>
                              )}
                            </>
                          )}
                        {(slot.bookingStatus === 'BOOKED' || slot.bookingStatus === 'PENDING_CANCEL') && !isSlotEnded(slot.date, slot.timeSlot) && (
                          <Button
                            variant="error"
                            size="sm"
                            className="py-1 font-bold text-xs bg-rose-600 hover:bg-rose-700 text-white border-none"
                            loading={toggleBusyMutation.isPending && selectedSlot?.date === slot.date && selectedSlot?.timeSlot === slot.timeSlot}
                            onClick={() => {
                              setSelectedSlot(slot);
                              if (window.confirm("Bạn có chắc chắn muốn báo bận ca học này? Lịch học của học viên sẽ bị hủy và hoàn lại số giờ tích lũy cho họ, đồng thời hệ thống sẽ tự động gửi email thông báo.")) {
                                toggleBusyMutation.mutate({ date: slot.date, timeSlot: slot.timeSlot });
                              }
                            }}
                          >
                            Báo bận
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedSlot(slot);
                            setIsDetailModalOpen(true);
                          }}
                          className="py-1 font-bold text-xs"
                        >
                          Chi tiết
                        </Button>
                      </>
                    )}

                    {slot.status !== 'HOLIDAY' && slot.status !== 'BOOKED' && !past && (
                      <>
                        <Button
                          variant={slot.status === 'BUSY' ? 'primary' : 'error'}
                          size="sm"
                          disabled={locked}
                          onClick={() => {
                            if (locked) {
                              warning('Lịch học của tuần này/tuần sau đã được khóa sau 18h30 Thứ Bảy. Bạn không thể thay đổi.');
                              return;
                            }
                            setSelectedSlotForBusyConfig(slot);
                            setBusyScope('hour');
                            setBusyAction(slot.status === 'BUSY' ? 'unlock' : 'lock');
                            setIsBusyConfigModalOpen(true);
                          }}
                          className="py-1 font-bold text-xs min-w-[90px]"
                        >
                          {slot.status === 'BUSY' ? 'Mở trống' : 'Báo bận'}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2">
            <Button
              variant="outline"
              className="w-full py-2.5 font-bold"
              onClick={() => setIsDayDetailsOpen(false)}
            >
              Đóng danh sách
            </Button>
          </div>
        </div>
      </Modal>

      {/* -------------------- CONFIGURE BUSY SCHEDULE MODAL -------------------- */}
      <Modal
        open={isBusyConfigModalOpen}
        onClose={() => setIsBusyConfigModalOpen(false)}
        title="Thiết lập buổi học"
        size="md"
      >
        {selectedSlotForBusyConfig && (
          <div className="py-4 space-y-5">
            {/* Reference Slot Info Card */}
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex items-start gap-3">
              <div>
                <h5 className="font-extrabold text-sky-950 text-sm">Ca đang chọn:</h5>
                <p className="text-xs text-sky-800 font-semibold mt-1">
                  Ca {selectedSlotForBusyConfig.timeSlot} ({getSlotTimeStr(selectedSlotForBusyConfig.timeSlot)}) ngày {selectedSlotForBusyConfig.date.split('-').reverse().join('/')}
                </p>
              </div>
            </div>

            {/* Action Selection (Lock/Unlock or Swap) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block font-semibold">Hành động</label>
              <div className="grid grid-cols-2 gap-2 bg-surface-container-low p-1.5 rounded-xl border border-surface-variant">
                {selectedSlotForBusyConfig.status === 'BUSY' ? (
                  <button
                    type="button"
                    onClick={() => setBusyAction('unlock')}
                    className={`py-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${busyAction === 'unlock'
                      ? 'bg-sky-600 text-white shadow-md font-extrabold'
                      : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                  >
                    Mở trống
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setBusyAction('lock')}
                    className={`py-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${busyAction === 'lock'
                      ? 'bg-rose-600 text-white shadow-md font-extrabold'
                      : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                  >
                    Báo bận
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBusyAction('swap')}
                  className={`py-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${busyAction === 'swap'
                    ? 'bg-indigo-650 shadow-md font-extrabold'
                    : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                >
                  Đổi lịch
                </button>
              </div>
            </div>

            {/* Select Target Instructor when Swap is chosen */}
            {busyAction === 'swap' && (
              <div className="space-y-3 p-3 bg-primary-container/55 border border-indigo-150 rounded-xl animate-fadeIn">
                <div className="space-y-1.5">
                  <label htmlFor="receiver-instructor-select" className="text-xs font-bold text-indigo-950 uppercase tracking-wider block font-semibold">
                    Chọn giảng viên đổi lịch
                  </label>
                  <select
                    id="receiver-instructor-select"
                    value={receiverId}
                    onChange={(e) => setReceiverId(e.target.value)}
                    disabled={isLoadingInstructors}
                    className="w-full rounded-xl border border-indigo-200 bg-surface px-3 py-2 text-sm outline-none transition-all focus:border-primary focus:ring-1 focus:ring-primary shadow-md"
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
                    <span className="text-[10px] text-disabled">Đang tải danh sách giảng viên...</span>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label htmlFor="swap-note-input" className="text-xs font-bold text-indigo-950 uppercase tracking-wider block font-semibold">
                      Ghi chú đổi lịch (Không bắt buộc)
                    </label>
                    <span className="text-[10px] text-slate-450 font-normal">
                      {swapNote.length}/255
                    </span>
                  </div>
                  <textarea
                    id="swap-note-input"
                    rows={2}
                    maxLength={255}
                    value={swapNote}
                    onChange={(e) => setSwapNote(e.target.value)}
                    placeholder="Nhập lý do đổi lịch hoặc lời nhắn..."
                    className="w-full rounded-xl border border-indigo-200 bg-surface px-3 py-2 text-sm outline-none resize-none transition-all focus:border-primary focus:ring-1 focus:ring-primary shadow-md"
                  />
                </div>
              </div>
            )}

            {/* Scope Selection */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block font-semibold">Phạm vi áp dụng</label>
              <div className="grid grid-cols-3 gap-2 bg-surface-container-low p-1.5 rounded-xl border border-surface-variant">
                <button
                  type="button"
                  onClick={() => setBusyScope('hour')}
                  className={`py-2 rounded-lg font-bold text-xs transition-all cursor-pointer ${busyScope === 'hour'
                    ? 'bg-surface text-primary shadow-md border border-surface-variant font-extrabold'
                    : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                >
                  Theo giờ (Ca này)
                </button>
                <button
                  type="button"
                  onClick={() => setBusyScope('day')}
                  className={`py-2 rounded-lg font-bold text-xs transition-all cursor-pointer ${busyScope === 'day'
                    ? 'bg-surface text-primary shadow-md border border-surface-variant font-extrabold'
                    : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                >
                  Theo ngày (Cả ngày)
                </button>
                <button
                  type="button"
                  onClick={() => setBusyScope('week')}
                  className={`py-2 rounded-lg font-bold text-xs transition-all cursor-pointer ${busyScope === 'week'
                    ? 'bg-surface text-primary shadow-md border border-surface-variant font-extrabold'
                    : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                >
                  Theo tuần (Cả tuần)
                </button>
              </div>
            </div>

            {/* CONFLECTED BOOKINGS WARNING (Báo đỏ nếu có học viên đặt lịch) */}
            {conflictedBookings.length > 0 && (
              <div className="bg-rose-50 border border-rose-300 text-rose-900 p-4 rounded-xl space-y-2.5">
                <div className="flex items-center gap-2 text-rose-700">
                  <span className="font-bold text-sm">Cảnh báo: Có {conflictedBookings.length} ca học đã được học viên đặt lịch!</span>
                </div>
                <div className="max-h-[120px] overflow-y-auto text-xs space-y-1.5 pl-2 border-l-2 border-rose-300/60 custom-scrollbar font-medium">
                  {conflictedBookings.map((s, idx) => (
                    <div key={idx} className="flex flex-wrap justify-between gap-1 py-0.5 border-b border-rose-100 last:border-0">
                      <span>Ngày {s.date.split('-').reverse().join('/')} - Ca {s.timeSlot}</span>
                      <span className="font-bold text-rose-800">HV: {s.learnerName} (SĐT: {s.learnerPhone})</span>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-rose-700 font-semibold leading-relaxed">
                  Lưu ý: Các ca đã có học viên đặt lịch ở trên sẽ KHÔNG bị thay đổi (giữ nguyên lịch học). Hệ thống sẽ chỉ báo bận đối với các ca còn trống.
                </p>
              </div>
            )}

            {/* Confirm Actions */}
            <div className="pt-2 space-y-2">
              <Button
                variant={busyAction === 'lock' ? 'error' : 'primary'}
                className="w-full py-2.5 font-bold text-xs"
                loading={busyAction === 'swap' ? createSwapMutation.isPending : toggleBusyBatchMutation.isPending}
                onClick={handleBusyConfigConfirm}
              >
                {busyAction === 'swap'
                  ? 'Gửi yêu cầu đổi lịch'
                  : `Xác nhận ${busyAction === 'lock' ? 'Khóa' : 'Mở'} bận`}
              </Button>
              <Button
                variant="outline"
                className="w-full py-2.5 font-bold text-xs"
                onClick={() => setIsBusyConfigModalOpen(false)}
              >
                Hủy bỏ
              </Button>
            </div>
          </div>
        )}
      </Modal>



      {/* -------------------- SWAP SCHEDULE REQUEST MODAL -------------------- */}
      <SwapRequestModal
        open={isSwapModalOpen}
        onClose={() => setIsSwapModalOpen(false)}
        defaultDate={swapTargetDate}
        defaultTimeSlot={swapTargetSlot}
      />

      {/* -------------------- PENDING SWAPS MODAL -------------------- */}
      <Modal
        open={isPendingSwapsModalOpen}
        onClose={() => setIsPendingSwapsModalOpen(false)}
        title="Danh sách yêu cầu đổi lịch nhận được"
        size="lg"
      >
        <div className="py-4 space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          {receivedSwaps.length === 0 ? (
            <div className="text-center py-8 text-neutral-500 font-medium text-sm">
              Không có yêu cầu đổi lịch nào đang chờ xử lý.
            </div>
          ) : (
            <div className="space-y-4">
              {receivedSwaps.map((req) => {
                const typeLabel = req.swapType === 'SLOT' ? 'Theo ca' : req.swapType === 'DAY' ? 'Theo ngày' : 'Theo tuần';
                return (
                  <div key={req.swapRequestId} className="border border-surface-variant rounded-xl p-4 bg-surface-container-lowest shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-neutral-850">GV yêu cầu: {req.senderName}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 uppercase">
                          {typeLabel}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 font-semibold">
                        Ngày đổi: {req.targetDate.split('-').reverse().join('/')} {req.timeSlot && `(Ca ${req.timeSlot})`}
                      </p>
                      {req.note && (
                        <p className="text-xs text-neutral-500 italic mt-1 bg-neutral-50 p-2 rounded border border-dashed">
                          Ghi chú: {req.note}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2 self-end md:self-center">
                      <Button
                        variant="primary"
                        size="sm"
                        loading={approveSwapMutation.isPending}
                        onClick={() => {
                          confirm({
                            title: 'Xác nhận đồng ý đổi lịch',
                            message: 'Bạn có chắc chắn muốn đồng ý yêu cầu đổi lịch này? Hệ thống sẽ thực hiện tráo đổi thông tin giảng viên và tự động gửi email cho học viên & giảng viên tương ứng.',
                            confirmLabel: 'Đồng ý',
                            cancelLabel: 'Hủy bỏ',
                            variant: 'warning',
                            onConfirm: async () => {
                              await approveSwapMutation.mutateAsync(req.swapRequestId);
                            }
                          });
                        }}
                        className="py-1 font-bold text-xs"
                      >
                        Đồng ý
                      </Button>
                      <Button
                        variant="error"
                        size="sm"
                        onClick={() => {
                          setSelectedSwapForReject(req.swapRequestId);
                          setRejectReason('');
                          setIsRejectModalOpen(true);
                        }}
                        className="py-1 font-bold text-xs bg-rose-600 hover:bg-rose-700 text-white border-none"
                      >
                        Từ chối
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="pt-2">
            <Button
              variant="outline"
              className="w-full py-2.5 font-bold"
              onClick={() => setIsPendingSwapsModalOpen(false)}
            >
              Đóng hộp thoại
            </Button>
          </div>
        </div>
      </Modal>

      {/* -------------------- REJECT REASON MODAL -------------------- */}
      <Modal
        open={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Từ chối yêu cầu đổi lịch"
        size="lg"
      >
        <div className="py-4 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Lý do từ chối</label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Vui lòng nhập lý do từ chối (bắt buộc)..."
              rows={3}
              className="w-full rounded-xl border border-strong bg-surface px-3 py-2 text-sm focus:border-primary focus:ring-primary shadow-md"
            />
          </div>
          <div className="pt-2 flex gap-2 w-[28rem]">
            <Button
              variant="primary"
              className="w-full py-2.5 font-bold bg-rose-600 hover:bg-rose-700 text-white border-none"
              loading={rejectSwapMutation.isPending}
              disabled={!rejectReason.trim()}
              onClick={() => {
                if (selectedSwapForReject) {
                  rejectSwapMutation.mutate({
                    requestId: selectedSwapForReject,
                    reason: rejectReason
                  }, {
                    onSuccess: () => {
                      setIsRejectModalOpen(false);
                      setSelectedSwapForReject(null);
                    }
                  });
                }
              }}
            >
              Xác nhận từ chối
            </Button>
            <Button
              variant="outline"
              className="w-full py-2.5 font-bold"
              onClick={() => setIsRejectModalOpen(false)}
            >
              Hủy bỏ
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog {...confirmProps} />
    </div>
  );
}
