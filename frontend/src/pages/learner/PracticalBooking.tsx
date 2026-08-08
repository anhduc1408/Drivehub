// d:\SE_GRA_ELE\drivehub\frontend\src\pages\learner\PracticalBooking.tsx
// Slots and lunch-break label are computed dynamically per selected LearningLocation
// (morningShift / afternoonShift fields), mirroring the logic in TeachingSchedule.tsx.
import { useState, useMemo, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { API_BASE_URL } from "@/constants";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Modal } from "@/components/ui/Modal";
import {
  useCreateBooking,
  useGetSlots,
  useCancelBooking,
  useGetLearnerBookingContext,
} from "@/hooks/useBookings";
import {
  useGetActiveLearningLocations,
  useGetAssignedInstructors,
} from "@/hooks/useLearningLocations";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { cancelBookingSchema } from "@/lib/validation";
import { z } from "zod";
import { Input } from "@/components/ui/Input";
import {
  Calendar,
  User,
  MapPin,
  Award,
  Info,
  Clock,
  BookOpen,
  Zap,
  Lock,
} from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { useGetSystemSettings } from "@/hooks/useSystemSettings";

type CancelBookingFormData = z.infer<typeof cancelBookingSchema>;

export default function PracticalBooking() {
  const queryClient = useQueryClient();
  const { error: toastError, warning: toastWarning } = useToast();
  const { mutate: createBooking, isPending } = useCreateBooking();
  const { mutate: cancelBooking, isPending: isCanceling } = useCancelBooking();

  const [selectedLocationId, setSelectedLocationId] = useState<string>("");
  const [selectedInstructorId, setSelectedInstructorId] = useState<string>("");

  useEffect(() => {
    if (!selectedInstructorId) return;

    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    let wsHost = "localhost:8080";
    if (API_BASE_URL.startsWith("http")) {
      wsHost = API_BASE_URL.replace(/^https?:\/\//, "");
    } else {
      wsHost = window.location.host;
    }
    const wsUrl = `${wsProtocol}//${wsHost}/ws/booking-slots?instructorId=${selectedInstructorId}`;

    console.log("[WebSocket-Slots] Connecting to:", wsUrl);
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log(
        "[WebSocket-Slots] Connection established for instructor:",
        selectedInstructorId,
      );
    };

    ws.onmessage = (event) => {
      try {
        const messageData = JSON.parse(event.data);
        console.log("[WebSocket-Slots] Message received:", messageData);
        if (
          messageData.event === "slot_changed" &&
          String(messageData.instructorId) === String(selectedInstructorId)
        ) {
          console.log(
            "[WebSocket-Slots] Invalidating slots query for instructor:",
            selectedInstructorId,
          );
          queryClient.invalidateQueries({ queryKey: ["bookings", "slots"] });
        }
      } catch (err) {
        console.error("[WebSocket-Slots] Error parsing message:", err);
      }
    };

    ws.onerror = (error) => {
      console.error("[WebSocket-Slots] Error:", error);
    };

    ws.onclose = (event) => {
      console.log("[WebSocket-Slots] Connection closed:", event.reason);
    };

    return () => {
      ws.close();
    };
  }, [selectedInstructorId, queryClient]);
  const [weekOffset, setWeekOffset] = useState<number>(0);

  // Learner context (quota + course from registration)
  const { data: contextRes, isLoading: isContextLoading } =
    useGetLearnerBookingContext();
  const learnerContext = contextRes?.result;
  console.log("learnerContext", learnerContext);
  const { data: locationsRes } = useGetActiveLearningLocations();
  const { data: assignedInstructorsRes } = useGetAssignedInstructors(
    Number(selectedLocationId),
  );
  const { data: settings = [] } = useGetSystemSettings();

  const locations = locationsRes?.result || [];
  const allAssignedInstructors = assignedInstructorsRes?.result || [];

  // Filter instructors by learner's courseId from context
  const instructors = useMemo(() => {
    if (!learnerContext?.courseId) return allAssignedInstructors;
    return allAssignedInstructors.filter(
      (inst) => inst.courseId === Number(learnerContext.courseId),
    );
  }, [allAssignedInstructors, learnerContext?.courseId]);

  // Realtime: useGetSlots has refetchInterval=30s as soft-realtime fallback.
  // Socket.IO is not yet configured on the backend — connection is skipped.

  // ── Next-week lock rule ──────────────────────────────────────────────────
  // Lịch tuần sau chỉ được mở theo cấu hình hệ thống (mặc định 18:30 Thứ 7 hàng tuần).
  const isNextWeekLocked = (): boolean => {
    const openDaySetting =
      settings.find((s) => s.settingKey === "BOOKING_OPEN_DAY")?.settingValue ||
      "SATURDAY";
    const openTimeSetting =
      settings.find((s) => s.settingKey === "BOOKING_OPEN_TIME")
        ?.settingValue || "18:30";

    const dayMap: Record<string, number> = {
      MONDAY: 1,
      TUESDAY: 2,
      WEDNESDAY: 3,
      THURSDAY: 4,
      FRIDAY: 5,
      SATURDAY: 6,
      SUNDAY: 7,
    };
    const openDayVal = dayMap[openDaySetting.toUpperCase()] || 6;

    const now = new Date();

    const getMondayOfCurrentWeek = (d: Date): Date => {
      const date = new Date(d);
      const day = date.getDay();
      const diff = date.getDate() - (day === 0 ? 6 : day - 1);
      const monday = new Date(date.setDate(diff));
      monday.setHours(0, 0, 0, 0);
      return monday;
    };

    const monday = getMondayOfCurrentWeek(now);
    const openDate = new Date(monday);
    openDate.setDate(monday.getDate() + (openDayVal - 1));

    const [hours, minutes] = openTimeSetting.split(":").map(Number);
    openDate.setHours(hours || 18, minutes || 30, 0, 0);

    return now.getTime() < openDate.getTime();
  };
  const nextWeekLocked = isNextWeekLocked();

  const getVnDayOfWeek = (dayName: string): string => {
    switch (dayName.toUpperCase()) {
      case "MONDAY":
        return "Thứ 2";
      case "TUESDAY":
        return "Thứ 3";
      case "WEDNESDAY":
        return "Thứ 4";
      case "THURSDAY":
        return "Thứ 5";
      case "FRIDAY":
        return "Thứ 6";
      case "SATURDAY":
        return "Thứ 7";
      case "SUNDAY":
        return "Chủ Nhật";
      default:
        return "Thứ 7";
    }
  };

  const openDaySetting =
    settings.find((s) => s.settingKey === "BOOKING_OPEN_DAY")?.settingValue ||
    "SATURDAY";
  const openTimeSetting =
    settings.find((s) => s.settingKey === "BOOKING_OPEN_TIME")?.settingValue ||
    "18:30";

  const handleWeekChange = (offset: number) => {
    if (offset === 1 && nextWeekLocked) {
      toastWarning(
        `Lịch tuần sau chưa được mở. Hệ thống tự động mở đăng ký sau ${openTimeSetting} ${getVnDayOfWeek(openDaySetting)} hàng tuần.`,
      );
      return;
    }
    setWeekOffset(offset);
  };

  const getWeekDates = (offset: number) => {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(today.setDate(diff + offset * 7));
    const dayNames = [
      "Thứ 2",
      "Thứ 3",
      "Thứ 4",
      "Thứ 5",
      "Thứ 6",
      "Thứ 7",
      "Chủ Nhật",
    ];
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = d
        .toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" })
        .replace(".", "/");
      const fullDateStr = d.toISOString().split("T")[0];
      dates.push({
        name: dayNames[i],
        date: dateStr,
        fullDate: fullDateStr,
        weekend: i >= 5,
      });
    }
    return dates;
  };

  const days = getWeekDates(weekOffset);
  const startDate = days[0]?.fullDate || "";
  const endDate = days[6]?.fullDate || "";

  const { data: slotsResponse } = useGetSlots(
    startDate,
    endDate,
    Number(selectedInstructorId),
  );
  const slots = slotsResponse?.result || [];

  const [selectedSlot, setSelectedSlot] = useState<{
    day: string;
    fullDate: string;
    time: string;
    ca: number;
    lateMinutes?: number;
    lateReason?: string;
  } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCancelBookingId, setSelectedCancelBookingId] = useState<
    number | null
  >(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  // ── Slot Detail Modal (info thầy khi click "Đã đặt") ──────────────────────
  const [isSlotDetailOpen, setIsSlotDetailOpen] = useState(false);
  const [selectedBookedSlotDetail, setSelectedBookedSlotDetail] = useState<{
    bookingId: number;
    day: string;
    fullDate: string;
    time: string;
    ca: number;
    lateMinutes?: number;
    lateReason?: string;
    instructorId: number;
  } | null>(null);

  const cancelForm = useForm<CancelBookingFormData>({
    resolver: zodResolver(cancelBookingSchema),
    defaultValues: { reason: "" },
  });

  // ── Dynamic slot-time helpers ─────────────────────────────────────────────
  // Derive shift hours from the selected location; fall back to system defaults.
  const selectedLocation = useMemo(
    () =>
      locations.find(
        (loc) => String(loc.learningLocationId) === selectedLocationId,
      ),
    [locations, selectedLocationId],
  );

  /** Parse a shift string like "07:00 - 12:00" → start/end hour numbers */
  const parseShift = (
    shift: string | undefined,
    defaultShift: string,
  ): { start: number; end: number } => {
    const src = shift || defaultShift;
    const parts = src.split("-");
    if (parts.length !== 2) return { start: 7, end: 12 };
    return {
      start: parseInt(parts[0].trim().split(":")[0], 10),
      end: parseInt(parts[1].trim().split(":")[0], 10),
    };
  };

  const morningShiftHours = parseShift(
    selectedLocation?.morningShift,
    "07:00 - 12:00",
  );
  const afternoonShiftHours = parseShift(
    selectedLocation?.afternoonShift,
    "13:00 - 18:00",
  );

  /** Build slot objects: { num, time } for morning (slots 1–6 max) */
  const morningTimes = useMemo(() => {
    const { start, end } = morningShiftHours;
    const pad = (n: number) => String(n).padStart(2, "0");
    const times = [];
    const numSlots = Math.min(end - start, 6);
    for (let i = 0; i < numSlots; i++) {
      times.push({
        num: 1 + i,
        time: `${pad(start + i)}:00-${pad(start + i + 1)}:00`,
      });
    }
    return times;
  }, [morningShiftHours.start, morningShiftHours.end]);

  /** Build slot objects: { num, time } for afternoon (slots 7–11 max) */
  const afternoonTimes = useMemo(() => {
    const { start, end } = afternoonShiftHours;
    const pad = (n: number) => String(n).padStart(2, "0");
    const times = [];
    const numSlots = Math.min(end - start, 5);
    for (let i = 0; i < numSlots; i++) {
      times.push({
        num: 7 + i,
        time: `${pad(start + i)}:00-${pad(start + i + 1)}:00`,
      });
    }
    return times;
  }, [afternoonShiftHours.start, afternoonShiftHours.end]);

  /** Lunch break label: morningEnd – afternoonStart */
  const lunchBreakLabel = useMemo(() => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `Nghỉ trưa (${pad(morningShiftHours.end)}:00 - ${pad(afternoonShiftHours.start)}:00)`;
  }, [morningShiftHours.end, afternoonShiftHours.start]);

  // ── Slot start-time helper (uses dynamic location shifts) ─────────────────
  const getSlotStartDateTime = (fullDate: string, ca: number): Date => {
    // Derive actual start hour from location shift config
    const startHour =
      ca >= 1 && ca <= 6
        ? morningShiftHours.start + (ca - 1)
        : afternoonShiftHours.start + (ca - 7);
    const d = new Date(`${fullDate}T00:00:00`);
    d.setHours(startHour, 0, 0, 0);
    return d;
  };

  const hoursUntilSlot = (fullDate: string, ca: number): number => {
    return (
      (getSlotStartDateTime(fullDate, ca).getTime() - Date.now()) /
      (1000 * 60 * 60)
    );
  };

  const handleBook = (
    day: string,
    fullDate: string,
    time: string,
    ca: number,
  ) => {
    // Guard: check quota before opening modal
    if (remaining <= 0) {
      toastError(
        "Quỹ giờ thực hành của bạn đã hết. Vui lòng liên hệ trung tâm để bổ sung.",
      );
      return;
    }
    // Guard: phải đặt trước ít nhất 12 tiếng
    const hours = hoursUntilSlot(fullDate, ca);
    if (hours < 12) {
      toastWarning(
        `Ca học này bắt đầu sau ${Math.max(0, Math.floor(hours))} tiếng nữa. Chỉ được đặt lịch trước ít nhất 12 tiếng.`,
      );
      return;
    }
    setSelectedSlot({ day, fullDate, time, ca });
    setIsModalOpen(true);
  };

  const handleCancelClick = (
    bookingId: number | undefined,
    day: string,
    fullDate: string,
    time: string,
    ca: number,
    lateMinutes?: number,
    lateReason?: string,
  ) => {
    if (!bookingId) return;
    setSelectedCancelBookingId(bookingId);
    setSelectedSlot({ day, fullDate, time, ca, lateMinutes, lateReason });
    cancelForm.reset();
    setIsCancelModalOpen(true);
  };

  const confirmBooking = () => {
    if (selectedSlot && selectedInstructorId) {
      createBooking(
        {
          instructorId: Number(selectedInstructorId),
          bookingDate: selectedSlot.fullDate,
          timeSlot: selectedSlot.ca,
        },
        { onSuccess: () => setIsModalOpen(false) },
      );
    }
  };

  const onSubmitCancel = (data: CancelBookingFormData) => {
    if (selectedCancelBookingId) {
      cancelBooking(
        { bookingId: selectedCancelBookingId, data: { reason: data.reason } },
        { onSuccess: () => setIsCancelModalOpen(false) },
      );
    }
  };

  const renderSlot = (dayIdx: number, ca: number, time: string) => {
    const currentDay = days[dayIdx];
    const slotData = slots.find(
      (s) => s.date === currentDay.fullDate && s.timeSlot === ca,
    );

    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    // Use dynamic shift hours to determine if slot has already started
    const slotStartHour =
      ca >= 1 && ca <= 6
        ? morningShiftHours.start + (ca - 1)
        : afternoonShiftHours.start + (ca - 7);
    const hasStarted =
      currentDay.fullDate < todayStr ||
      (currentDay.fullDate === todayStr && now.getHours() >= slotStartHour);

    // Slot đóng đăng ký nếu đã bắt đầu HOẶC còn < 12 tiếng (chỉ áp dụng cho ô trống)
    const hoursLeft = hoursUntilSlot(currentDay.fullDate, ca);
    const isBookingClosed = hasStarted || hoursLeft < 12;

    // BOOKED_BY_ME luôn hiện trước (để học viên vẫn click hủy dù còn < 12h)
    if (slotData?.status === "BOOKED_BY_ME") {
      const isLate = slotData.lateMinutes && slotData.lateMinutes > 0;
      return (
        <div
          onClick={() => {
            if (!slotData.bookingId) return;
            setSelectedBookedSlotDetail({
              bookingId: Number(slotData.bookingId),
              day: currentDay.date,
              fullDate: currentDay.fullDate,
              time,
              ca,
              lateMinutes: slotData.lateMinutes,
              lateReason: slotData.lateReason,
              instructorId: Number(selectedInstructorId),
            });
            setIsSlotDetailOpen(true);
          }}
          className={`w-full h-full min-h-[56px] flex flex-col items-center justify-center border rounded font-label-sm font-semibold cursor-pointer transition-colors ${isLate ? "bg-amber-50 border-amber-500 hover:bg-amber-100/50 text-amber-700" : "bg-[#c8e6c9] border border-success hover:bg-success/20 text-success"}`}
        >
          <span>{isLate ? `Muộn ${slotData.lateMinutes}p` : "Đã đặt"}</span>
        </div>
      );
    }

    if (isBookingClosed) {
      return (
        <div className="w-full h-full min-h-[56px] flex items-center justify-center bg-surface-variant/40 border border-dashed border-outline-variant rounded text-on-surface-variant font-label-sm opacity-60">
          Quá hạn
        </div>
      );
    }

    if (slotData?.status === "BUSY") {
      return (
        <div className="w-full h-full min-h-[56px] flex items-center justify-center bg-[#ffdad6] border border-error rounded text-error font-label-sm font-semibold">
          Đã bận
        </div>
      );
    }

    if (slotData?.status === "HOLIDAY") {
      return (
        <div className="w-full h-full min-h-[56px] flex flex-col items-center justify-center bg-yellow-100 border border-yellow-400 rounded text-yellow-700 font-label-sm font-semibold">
          <span className="material-symbols-outlined text-[16px]">
            event_busy
          </span>
          Nghỉ lễ
        </div>
      );
    }

    return (
      <button
        onClick={() =>
          handleBook(currentDay.date, currentDay.fullDate, time, ca)
        }
        className="w-full h-full min-h-[56px] flex flex-col items-center justify-center bg-[#d2e4ff] border border-primary text-primary hover:bg-[#a0c9ff] rounded transition-all font-label-sm font-semibold cursor-pointer"
      >
        Đăng ký
      </button>
    );
  };

  const selectedInstructorName =
    instructors.find((i) => String(i.instructorId) === selectedInstructorId)
      ?.instructorName || "Giảng viên";

  // Quota display
  const quota = learnerContext?.practiceQuota ?? 0;
  const used = learnerContext?.usedSlots ?? 0;
  const remaining = quota - used;
  const percent = quota > 0 ? Math.round((used / quota) * 100) : 0;

  return (
    <div className="max-w-container-max mx-auto pb-32">
      {/* Header */}
      <header className="flex flex-col gap-4 mb-8">
        <div>
          <h1 className="text-headline-lg font-headline-lg text-primary tracking-tight">
            Đăng ký lịch tập lái
          </h1>
          <p className="font-body-md text-on-surface-variant mt-2">
            Chọn khung giờ phù hợp để rèn luyện kỹ năng lái xe chuyên nghiệp.
          </p>
        </div>
        <div className="bg-error-container/30 border border-error/20 p-4 rounded-xl flex items-start gap-4">
          <Info className="text-error mt-0.5" size={20} />
          <p className="font-label-md text-on-error-container">
            <strong>Lưu ý:</strong> Trang này{" "}
            <span className="font-bold">chỉ</span> dành cho học viên{" "}
            <span className="font-bold">ĐÃ ĐĂNG KÍ HỌC Ô TÔ</span>. Lịch học
            tuần sau sẽ chính thức được mở đăng ký vào lúc{" "}
            <span className="font-bold">18:30 Thứ 7</span> hằng tuần.
          </p>
        </div>
      </header>

      {/* Quỹ giờ học + Điểm danh */}
      {isContextLoading ? (
        <div className="bg-surface rounded-xl border border-surface-variant p-5 mb-6 animate-pulse h-36" />
      ) : learnerContext?.courseCategory?.startsWith("B") ? (
        <>
          <section className="bg-surface rounded-xl border border-surface-variant p-5 mb-6 shadow-md space-y-4">
            {/* Top row: course + quota + remaining */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <BookOpen size={20} className="text-primary" />
                </div>
                <div>
                  <p className="text-xs text-on-surface-variant font-medium">
                    Khóa học đang học
                  </p>
                  <p className="font-bold text-on-surface text-sm">
                    {learnerContext.courseName}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                  <Clock size={20} className="text-success" />
                </div>
                <div>
                  <p className="text-xs text-on-surface-variant font-medium">
                    Quỹ giờ thực hành
                  </p>
                  <p className="font-bold text-on-surface text-sm">
                    Đã học: <span className="text-primary">{used}</span> /{" "}
                    <span className="text-on-surface-variant font-normal">
                      {quota}
                    </span>{" "}
                    giờ
                    <span className="ml-2 text-on-surface-variant font-normal">
                      ({percent}%)
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-info/10 flex items-center justify-center">
                  <Zap size={20} className="text-info" />
                </div>
                <div>
                  <p className="text-xs text-on-surface-variant font-medium">
                    Còn lại
                  </p>
                  <p className="font-bold text-success text-sm">
                    {remaining} giờ có thể đăng ký học
                  </p>
                </div>
              </div>
            </div>

            {/* Progress bar */}
            <div>
              <div className="flex justify-between text-xs text-on-surface-variant mb-1">
                <span>
                  Cần hoàn thành: <strong>{quota} giờ</strong>
                </span>
                <span>{percent}%</span>
              </div>
              <div className="w-full h-2 bg-surface-variant rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(percent, 100)}%` }}
                />
              </div>
              <p className="text-xs text-primary font-semibold mt-1">
                Còn {remaining} giờ có thể đăng ký học
              </p>
            </div>

            {/* Attendance stats chips */}
            <div className="flex flex-wrap gap-3 pt-1 border-t border-surface-variant/60">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-semibold text-emerald-700">
                  Có mặt: <strong>{learnerContext.presentCount ?? 0}</strong>{" "}
                  buổi
                </span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-rose-50 border border-rose-200 rounded-full">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <span className="text-xs font-semibold text-rose-700">
                  Vắng mặt: <strong>{learnerContext.absentCount ?? 0}</strong>{" "}
                  buổi
                </span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-full">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span className="text-xs font-semibold text-amber-700">
                  Chờ điểm danh:{" "}
                  <strong>
                    {Math.max(
                      0,
                      used -
                        (learnerContext.presentCount ?? 0) -
                        (learnerContext.absentCount ?? 0),
                    )}
                  </strong>{" "}
                  buổi
                </span>
              </div>
            </div>
          </section>

          {/* Guide Notes */}
          <div className="bg-blue-50/50 border border-blue-200 p-4 rounded-xl mb-6 flex items-start gap-3 shadow-sm">
            <Info className="text-blue-600 mt-0.5 shrink-0" size={20} />
            <div className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <p>
                <strong className="text-blue-800">Lưu ý 1:</strong> Đối với 6 ca
                học đầu, học viên thoải mái đăng kí theo lịch rảnh của mình nha.
                Học viên nên chia đều các tuần ra để học sẽ đảm bảo được kiến
                thức trong quá trình học.
              </p>
              <p>
                4 ca học cuối là ca học thứ 7, 8, 9, 10 tập trung ôn luyện mẹo
                đi thi sa hình sát hạch đảm bảo ko quên mẹo quan trọng, thi là
                Đỗ. Khi đăng kí lịch thi Sát Hạch với trung tâm hoàn tất, học
                viên mới nên đăng kí 4 buổi còn lại này nha các học viên thân
                yêu !!
              </p>
            </div>
          </div>

          {/* Schedule Filters */}
          <section className="bg-surface-container-lowest p-6 rounded-xl border border-surface-variant mb-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            <div>
              <label className="block text-sm font-bold text-neutral-700 mb-1.5 flex items-center gap-1">
                <MapPin size={16} />
                <span>Khu vực học</span>
              </label>
              <Select
                options={[
                  { label: "Chọn khu vực...", value: "" },
                  ...locations.map((loc) => ({
                    label: `${loc.yardName} (${loc.areaName})`,
                    value: String(loc.learningLocationId),
                  })),
                ]}
                value={selectedLocationId}
                onChange={(e) => {
                  setSelectedLocationId(e.target.value);
                  setSelectedInstructorId("");
                }}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-neutral-700 mb-1.5 flex items-center gap-1">
                <Award size={16} />
                <span>Hạng xe</span>
              </label>
              <input
                type="text"
                value={
                  isContextLoading
                    ? "Đang tải..."
                    : learnerContext?.courseCategory?.startsWith("B")
                      ? learnerContext.courseName
                      : "Chưa có thông tin hạng học"
                }
                disabled
                className="w-full px-3 py-2 rounded-xl border border-surface-variant bg-surface-container text-on-surface-variant font-medium cursor-not-allowed text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-neutral-700 mb-1.5 flex items-center gap-1">
                <User size={16} />
                <span>Giảng viên phụ trách</span>
              </label>
              <Select
                options={[
                  {
                    label:
                      instructors.length === 0 && selectedLocationId
                        ? "Không có giảng viên phù hợp"
                        : "Chọn giảng viên...",
                    value: "",
                  },
                  ...instructors.map((inst) => ({
                    label: inst.instructorName,
                    value: String(inst.instructorId),
                  })),
                ]}
                disabled={!selectedLocationId || !learnerContext}
                value={selectedInstructorId}
                onChange={(e) => setSelectedInstructorId(e.target.value)}
              />
            </div>
          </section>

          {/* Calendar or Placeholder */}
          {!selectedInstructorId ? (
            <div className="text-center py-20 border border-dashed border-surface-variant rounded-xl bg-surface-container-lowest">
              <Calendar
                size={48}
                className="mx-auto text-neutral-400 mb-3 opacity-60"
              />
              <h3 className="text-base font-semibold text-neutral-800">
                Vui lòng chọn đầy đủ thông tin bộ lọc
              </h3>
              <p className="text-sm text-neutral-500 mt-1 max-w-md mx-auto">
                Chọn Khu vực học và Giảng viên phụ trách để tải lịch dạy khả
                dụng.
              </p>
            </div>
          ) : (
            <>
              {/* Week Navigation */}
              <div className="flex flex-col gap-4 mb-6">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {[-1, 0, 1].map((offset) => {
                    const isLocked = offset === 1 && nextWeekLocked;
                    const isActive = weekOffset === offset;
                    return (
                      <button
                        key={offset}
                        onClick={() => handleWeekChange(offset)}
                        title={
                          isLocked ? "Mở sau 18:30 Thứ 7 hàng tuần" : undefined
                        }
                        className={`px-6 py-2 rounded-full border-2 font-label-md transition-colors flex-shrink-0 flex items-center gap-1.5
                      ${
                        isLocked
                          ? "border-outline-variant text-on-surface-variant bg-surface-container cursor-not-allowed opacity-60"
                          : isActive
                            ? "border-primary bg-primary text-white"
                            : "border-primary text-primary hover:bg-primary/5"
                      }`}
                      >
                        {isLocked && <Lock size={13} />}
                        {offset === -1
                          ? "Tuần trước"
                          : offset === 0
                            ? "Hiện tại"
                            : "Tuần sau"}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="flex flex-wrap gap-6 bg-surface-container-low p-4 rounded-xl border border-surface-variant">
                  {[
                    {
                      bg: "bg-[#d2e4ff]",
                      border: "border-primary",
                      text: "text-primary",
                      label: "Sẵn sàng",
                    },
                    {
                      bg: "bg-[#c8e6c9]",
                      border: "border-success",
                      text: "text-success",
                      label: "Đã đặt",
                    },
                    {
                      bg: "bg-[#ffdad6]",
                      border: "border-error",
                      text: "text-error",
                      label: "Đã bận",
                    },
                    {
                      bg: "bg-yellow-100",
                      border: "border-yellow-400",
                      text: "text-yellow-700",
                      label: "Nghỉ lễ",
                    },
                    {
                      bg: "bg-surface-variant/40",
                      border: "border-dashed border-outline-variant",
                      text: "text-on-surface-variant",
                      label: "Quá hạn",
                    },
                  ].map(({ bg, border, text, label }) => (
                    <div key={label} className="flex items-center gap-2">
                      <div
                        className={`w-4 h-4 rounded ${bg} border ${border}`}
                      />
                      <span className={`font-label-sm ${text} font-semibold`}>
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Weekly Grid */}
              <div className="bg-surface rounded-xl border border-surface-variant overflow-hidden shadow-md mb-12">
                <div className="overflow-x-auto custom-scrollbar">
                  <div className="min-w-full">
                    {/* Header */}
                    <div className="grid grid-cols-[100px_repeat(7,minmax(140px,1fr))] border-b border-surface-variant bg-surface-variant/30">
                      <div className="p-4 flex items-center justify-center border-r border-surface-variant font-label-sm text-on-surface-variant uppercase bg-surface-container">
                        Giờ học
                      </div>
                      {days.map((day, idx) => (
                        <div
                          key={idx}
                          className={`p-4 flex flex-col items-center border-r border-surface-variant ${day.weekend ? "text-error" : "text-on-surface-variant"}`}
                        >
                          <span className="font-label-sm">{day.name}</span>
                          <span className="font-title-md text-title-md">
                            {day.date}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="divide-y divide-surface-variant">
                      {morningTimes.map((t) => (
                        <div
                          key={t.num}
                          className="grid grid-cols-[100px_repeat(7,minmax(140px,1fr))]"
                        >
                          <div className="p-2 flex flex-col items-center justify-center border-r border-surface-variant bg-surface-container text-on-surface">
                            <span className="font-label-sm font-bold">
                              Ca {t.num}
                            </span>
                            <span className="text-[10px] text-on-surface-variant">
                              {t.time}
                            </span>
                          </div>
                          {days.map((_, idx) => (
                            <div
                              key={idx}
                              className="p-2 border-r border-surface-variant flex items-center justify-center"
                            >
                              {renderSlot(idx, t.num, t.time)}
                            </div>
                          ))}
                        </div>
                      ))}

                      {/* Lunch break */}
                      <div className="grid grid-cols-[100px_repeat(7,minmax(140px,1fr))] bg-surface-container-highest border-y border-surface-variant/50">
                        <div className="p-2 border-r border-surface-variant bg-surface-container" />
                        <div className="col-span-7 flex items-center justify-center py-3 font-label-md text-primary font-bold italic tracking-widest uppercase">
                          {lunchBreakLabel}
                        </div>
                      </div>

                      {afternoonTimes.map((t) => (
                        <div
                          key={t.num}
                          className="grid grid-cols-[100px_repeat(7,minmax(140px,1fr))]"
                        >
                          <div className="p-2 flex flex-col items-center justify-center border-r border-surface-variant bg-surface-container text-on-surface">
                            <span className="font-label-sm font-bold">
                              Ca {t.num}
                            </span>
                            <span className="text-[10px] text-on-surface-variant">
                              {t.time}
                            </span>
                          </div>
                          {days.map((_, idx) => (
                            <div
                              key={idx}
                              className="p-2 border-r border-surface-variant flex items-center justify-center"
                            >
                              {renderSlot(idx, t.num, t.time)}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      ) : learnerContext ? (
        <div className="bg-surface-container-lowest p-8 text-center rounded-xl border border-surface-variant mb-6 shadow-sm">
          <p className="text-on-surface-variant text-lg">
            Khóa học của bạn (
            <span className="font-bold">{learnerContext.courseName}</span>)
            không yêu cầu đăng ký lịch học thực hành qua hệ thống này.
          </p>
        </div>
      ) : null}

      {/* Booking Confirmation Modal */}
      {(() => {
        const confirmInstructor = instructors.find(
          (i) => String(i.instructorId) === selectedInstructorId,
        );
        return (
          <Modal
            open={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title="Xác nhận đăng ký ca học"
            size="md"
          >
            <div className="space-y-4 py-3">
              {/* Instructor card */}
              <div className="flex items-center gap-4 bg-primary/5 border border-primary/20 p-4 rounded-xl">
                <div className="shrink-0">
                  {confirmInstructor?.instructorAvatarUrl ? (
                    <img
                      src={confirmInstructor.instructorAvatarUrl}
                      alt={confirmInstructor.instructorName}
                      className="w-14 h-14 rounded-full object-cover border-2 border-primary/30 shadow"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-primary/10 border-2 border-primary/20 flex items-center justify-center">
                      <User size={24} className="text-primary" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-on-surface-variant font-medium mb-0.5">
                    Giảng viên phụ trách
                  </p>
                  <p className="font-bold text-on-surface text-base leading-tight">
                    {confirmInstructor?.instructorName || selectedInstructorName}
                  </p>
                  {confirmInstructor?.instructorPhone && (
                    <p className="text-sm text-on-surface-variant mt-0.5">
                      📞 {confirmInstructor.instructorPhone}
                    </p>
                  )}
                  {confirmInstructor?.instructorEmail && (
                    <p className="text-xs text-on-surface-variant/70 mt-0.5 truncate">
                      ✉️ {confirmInstructor.instructorEmail}
                    </p>
                  )}
                </div>
              </div>

              {/* Session info */}
              <div className="space-y-0 divide-y divide-surface-variant/50">
                <div className="flex justify-between items-center py-2.5">
                  <span className="text-on-surface-variant font-label-md flex items-center gap-1.5">
                    <Clock size={15} />
                    Thời gian
                  </span>
                  <span className="text-on-surface font-bold">
                    {selectedSlot?.time}, {selectedSlot?.day} (
                    {selectedSlot?.fullDate})
                  </span>
                </div>
                <div className="flex justify-between items-center py-2.5">
                  <span className="text-on-surface-variant font-label-md flex items-center gap-1.5">
                    <BookOpen size={15} />
                    Khóa học
                  </span>
                  <span className="text-on-surface font-semibold text-sm">
                    {learnerContext?.courseName || "—"}
                  </span>
                </div>
              </div>

              {/* Notice */}
              <div className="bg-surface-variant/30 p-3.5 rounded-xl text-on-surface-variant text-body-sm">
                Đăng ký sẽ trừ <strong>1 giờ</strong> vào quỹ giờ thực hành.
                Bạn có thể hủy tự do trước{" "}
                <strong>1 giờ</strong> bắt đầu ca.
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setIsModalOpen(false)}
                disabled={isPending}
              >
                Hủy
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={confirmBooking}
                loading={isPending}
              >
                Xác nhận đăng ký
              </Button>
            </div>
          </Modal>
        );
      })()}

      {/* Slot Detail Modal — Thông tin ca học "Đã đặt" */}
      {(() => {
        const detailInstructor = selectedBookedSlotDetail
          ? instructors.find(
              (i) => i.instructorId === selectedBookedSlotDetail.instructorId,
            )
          : null;
        return (
          <Modal
            open={isSlotDetailOpen}
            onClose={() => setIsSlotDetailOpen(false)}
            title="Thông tin ca học"
            size="md"
          >
            <div className="space-y-4 py-2">
              {/* Instructor card */}
              <div className="flex items-center gap-4 bg-surface-container-low p-4 rounded-xl border border-surface-variant">
                <div className="relative shrink-0">
                  {detailInstructor?.instructorAvatarUrl ? (
                    <img
                      src={detailInstructor.instructorAvatarUrl}
                      alt={detailInstructor.instructorName}
                      className="w-16 h-16 rounded-full object-cover border-2 border-primary/30 shadow"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-primary/10 border-2 border-primary/20 flex items-center justify-center">
                      <User size={28} className="text-primary" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-on-surface-variant font-medium mb-0.5">
                    Giảng viên phụ trách
                  </p>
                  <p className="font-bold text-on-surface text-base leading-tight">
                    {detailInstructor?.instructorName ||
                      selectedInstructorName}
                  </p>
                  {detailInstructor?.instructorPhone && (
                    <p className="text-sm text-on-surface-variant mt-0.5">
                      📞 {detailInstructor.instructorPhone}
                    </p>
                  )}
                  {detailInstructor?.instructorEmail && (
                    <p className="text-xs text-on-surface-variant/70 mt-0.5 truncate">
                      ✉️ {detailInstructor.instructorEmail}
                    </p>
                  )}
                </div>
              </div>

              {/* Session info */}
              <div className="space-y-2">
                <div className="flex justify-between items-center py-2 border-b border-surface-variant/50">
                  <span className="text-on-surface-variant font-label-md flex items-center gap-1.5">
                    <Clock size={15} />
                    Thời gian
                  </span>
                  <span className="text-on-surface font-bold">
                    {selectedBookedSlotDetail?.time},{" "}
                    {selectedBookedSlotDetail?.day} (
                    {selectedBookedSlotDetail?.fullDate})
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-surface-variant/50">
                  <span className="text-on-surface-variant font-label-md flex items-center gap-1.5">
                    <BookOpen size={15} />
                    Khóa học
                  </span>
                  <span className="text-on-surface font-semibold text-sm">
                    {learnerContext?.courseName || "—"}
                  </span>
                </div>
                {selectedBookedSlotDetail?.lateMinutes && selectedBookedSlotDetail.lateMinutes > 0 && (
                  <div className="bg-amber-50 border border-amber-300 text-amber-900 p-3 rounded-xl text-xs font-semibold">
                    <div className="flex items-center gap-2 text-amber-700">
                      <span className="material-symbols-outlined text-[16px]">alarm</span>
                      <span>Giảng viên báo muộn {selectedBookedSlotDetail.lateMinutes} phút</span>
                    </div>
                    {selectedBookedSlotDetail.lateReason && (
                      <p className="pl-6 text-amber-800/80 font-medium mt-1">
                        Lý do: {selectedBookedSlotDetail.lateReason}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSlotDetailOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border-2 border-surface-variant text-on-surface-variant font-semibold text-sm hover:bg-surface-container transition-colors"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSlotDetailOpen(false);
                    if (selectedBookedSlotDetail) {
                      handleCancelClick(
                        selectedBookedSlotDetail.bookingId,
                        selectedBookedSlotDetail.day,
                        selectedBookedSlotDetail.fullDate,
                        selectedBookedSlotDetail.time,
                        selectedBookedSlotDetail.ca,
                        selectedBookedSlotDetail.lateMinutes,
                        selectedBookedSlotDetail.lateReason,
                      );
                    }
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-error/10 border-2 border-error/30 text-error font-semibold text-sm hover:bg-error/20 transition-colors"
                >
                  Yêu cầu hủy ca
                </button>
              </div>
            </div>
          </Modal>
        );
      })()}

      {/* Cancellation Modal */}
      <Modal
        open={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title="Hủy lịch tập lái"
        size="md"
      >
        {(() => {
          // Compute hours remaining when modal opens
          const hoursLeft = selectedSlot
            ? hoursUntilSlot(selectedSlot.fullDate, selectedSlot.ca)
            : Infinity;
          const isFreeCancellation = hoursLeft >= 1;

          return (
            <form
              onSubmit={cancelForm.handleSubmit(onSubmitCancel)}
              className="space-y-4 py-4"
            >
              {/* Late warning banner */}
              {selectedSlot?.lateMinutes && selectedSlot.lateMinutes > 0 ? (
                <div className="bg-amber-50 border border-amber-300 text-amber-900 p-4 rounded-xl space-y-1 text-xs font-semibold shadow-md">
                  <div className="flex items-center gap-2 text-amber-700">
                    <span className="material-symbols-outlined text-[18px]">
                      alarm
                    </span>
                    <span className="font-bold text-[13px]">
                      Giảng viên báo muộn {selectedSlot.lateMinutes} phút
                    </span>
                  </div>
                  {selectedSlot.lateReason && (
                    <p className="pl-6 text-amber-800/80 font-medium">
                      Lý do: {selectedSlot.lateReason}
                    </p>
                  )}
                </div>
              ) : null}

              {/* Slot info */}
              <div className="flex justify-between items-center py-2 border-b border-surface-variant/50">
                <span className="text-on-surface-variant font-label-md">
                  Ca học
                </span>
                <span className="text-on-surface font-bold">
                  {selectedSlot?.time}, {selectedSlot?.day} (
                  {selectedSlot?.fullDate})
                </span>
              </div>

              {isFreeCancellation ? (
                /* --- FREE CANCELLATION (> 1 hour) --- */
                <>
                  <div className="bg-success/10 border border-success/30 p-4 rounded-xl flex items-start gap-3">
                    <p className="font-label-md text-success">
                      Bạn còn <strong>{Math.floor(hoursLeft)} tiếng</strong>{" "}
                      trước ca học. Huỷ tự do — quỹ giờ sẽ được hoàn lại đầy đủ.
                      Giảng viên sẽ nhận được mail thông báo tự động.
                    </p>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setIsCancelModalOpen(false)}
                      disabled={isCanceling}
                    >
                      Quay lại
                    </Button>
                    <Button
                      type="button"
                      variant="error"
                      className="flex-1"
                      loading={isCanceling}
                      onClick={() => onSubmitCancel({ reason: "" })}
                    >
                      Xác nhận hủy
                    </Button>
                  </div>
                </>
              ) : (
                /* --- LATE CANCELLATION (< 1 hour) --- */
                <>
                  <div className="bg-error-container/30 border border-error/30 p-4 rounded-xl flex items-start gap-3">
                    <p className="font-label-md text-on-error-container">
                      <strong>Sát giờ!</strong> Ca học bắt đầu sau chưa đến{" "}
                      <strong>1 tiếng</strong>. Yêu cầu hủy sẽ được gửi đến
                      giảng viên để <strong>duyệt</strong>. Quỹ giờ chưa được
                      hoàn lại cho đến khi được chấp thuận.
                    </p>
                  </div>
                  <Input
                    label="Lý do hủy lịch (bắt buộc, tối thiểu 10 ký tự)"
                    placeholder="Nhập lý do hủy lịch..."
                    {...cancelForm.register("reason")}
                    error={cancelForm.formState.errors.reason?.message}
                  />
                  <div className="flex gap-2 mt-4">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setIsCancelModalOpen(false)}
                      disabled={isCanceling}
                    >
                      Quay lại
                    </Button>
                    <Button
                      type="submit"
                      variant="error"
                      className="flex-1"
                      loading={isCanceling}
                    >
                      Gữi yêu cầu duyệt
                    </Button>
                  </div>
                </>
              )}
            </form>
          );
        })()}
      </Modal>
    </div>
  );
}
