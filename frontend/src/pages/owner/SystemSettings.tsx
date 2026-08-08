// c:\Code\DoAn\frontend\src\pages\owner\SystemSettings.tsx
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Calendar,
  BookOpen,
  AlertTriangle,
  Save,
  Trash2,
  Clock,
  Award,
  Info
} from 'lucide-react';
import {
  useGetSystemSettings,
  useUpdateSystemSetting,
  useCancelNextWeekBookings,
  useConfirm
} from '@/hooks';
import { useCourses } from '@/hooks/useCourse';
import {
  Button,
  Input,
  ConfirmDialog
} from '@/components/ui';

// ============================================================
// VALIDATION SCHEMAS
// ============================================================

const bookingGateSchema = z.object({
  bookingOpenDay: z.string(),
  bookingOpenTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Định dạng giờ không hợp lệ (HH:mm)'),
});

const examConfigSchema = z.object({
  randomQuestions: z.number().min(1, 'Số câu hỏi ngẫu nhiên phải >= 1'),
  timeLimit: z.number().min(1, 'Thời gian làm bài phải >= 1 phút'),
  passingScore: z.number().min(1, 'Điểm đỗ phải >= 1'),
  totalQuestions: z.number().min(1, 'Tổng số câu hỏi phải >= 1'),
}).refine(data => data.passingScore <= data.totalQuestions, {
  message: 'Số câu hỏi đúng để đỗ không được vượt quá tổng số câu',
  path: ['passingScore'],
}).refine(data => data.randomQuestions <= data.totalQuestions, {
  message: 'Số câu hỏi ngẫu nhiên không được vượt quá tổng số câu',
  path: ['randomQuestions'],
});

type BookingGateValues = z.infer<typeof bookingGateSchema>;
type ExamConfigValues = z.infer<typeof examConfigSchema>;

// ============================================================
// SUB-COMPONENTS
// ============================================================

interface CourseExamConfigCardProps {
  course: any;
  settings: any[];
  onSave: (key: string, values: ExamConfigValues) => void;
}

function CourseExamConfigCard({ course, settings, onSave }: CourseExamConfigCardProps) {
  const getSettingKeyForCourse = (c: any): string => {
    const cat = c.category?.toUpperCase();
    const name = c.name?.toUpperCase() || "";
    if (cat === "A1") return "EXAM_CONFIG_A1";
    if (cat === "A") return "EXAM_CONFIG_A";
    if (cat === "B") {
      if (name.includes("TỰ ĐỘNG") || name.includes("B1")) {
        return "EXAM_CONFIG_B_AUTO";
      }
      if (name.includes("SỐ SÀN") || name.includes("B2")) {
        return "EXAM_CONFIG_B_MANUAL";
      }
    }
    return `EXAM_CONFIG_COURSE_${c.courseId}`;
  };

  const settingKey = getSettingKeyForCourse(course);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ExamConfigValues>({
    resolver: zodResolver(examConfigSchema),
  });

  useEffect(() => {
    const setting = settings.find(s => s.settingKey === settingKey);
    if (setting?.settingValue) {
      try {
        const config = JSON.parse(setting.settingValue);
        setValue('randomQuestions', config.randomQuestions);
        setValue('timeLimit', config.timeLimit);
        setValue('passingScore', config.passingScore);
        setValue('totalQuestions', config.totalQuestions);
      } catch (e) {
        console.error('Failed to parse config for key ' + settingKey, e);
      }
    } else {
      const cat = course.category?.toUpperCase();
      if (cat === "A1") {
        setValue('randomQuestions', 25);
        setValue('timeLimit', 19);
        setValue('passingScore', 21);
        setValue('totalQuestions', 25);
      } else if (cat === "A") {
        setValue('randomQuestions', 25);
        setValue('timeLimit', 19);
        setValue('passingScore', 23);
        setValue('totalQuestions', 25);
      } else if (cat?.startsWith("B")) {
        setValue('randomQuestions', 30);
        setValue('timeLimit', 20);
        setValue('passingScore', 27);
        setValue('totalQuestions', 30);
      } else {
        setValue('randomQuestions', 35);
        setValue('timeLimit', 22);
        setValue('passingScore', 32);
        setValue('totalQuestions', 35);
      }
    }
  }, [settings, settingKey, setValue, course]);

  const onSubmit = (values: ExamConfigValues) => {
    onSave(settingKey, values);
  };

  return (
    <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-5 space-y-4 flex flex-col justify-between">
      <div>
        <h4 className="font-extrabold text-base text-neutral-850 border-b border-neutral-200 pb-2 flex items-center justify-between">
          <span>{course.name}</span>
          <span className="text-xs text-neutral-400 font-medium">(Hạng {course.category})</span>
        </h4>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 pt-3">
          <Input
            label="Số câu hỏi ngẫu nhiên"
            type="number"
            error={errors.randomQuestions?.message}
            required
            {...register('randomQuestions', { valueAsNumber: true })}
          />
          <Input
            label="Thời gian làm bài (phút)"
            type="number"
            error={errors.timeLimit?.message}
            required
            {...register('timeLimit', { valueAsNumber: true })}
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Số câu đúng tối thiểu"
              type="number"
              error={errors.passingScore?.message}
              required
              {...register('passingScore', { valueAsNumber: true })}
            />
            <Input
              label="Tổng số câu hỏi đề"
              type="number"
              error={errors.totalQuestions?.message}
              required
              {...register('totalQuestions', { valueAsNumber: true })}
            />
          </div>
          <div className="flex justify-end pt-3">
            <Button size="sm" type="submit" leftIcon={<Save size={14} />}>
              Cập nhật {course.category}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================
// SYSTEM SETTINGS PAGE
// ============================================================

export default function SystemSettings() {
  const [activeTab, setActiveTab] = useState<'booking' | 'exam'>('booking');

  // Hooks APIs
  const { data: settings = [], isLoading: isSettingsLoading } = useGetSystemSettings();
  const updateSettingMutation = useUpdateSystemSetting();
  const cancelBookingsMutation = useCancelNextWeekBookings();

  const { data: coursesRes } = useCourses({ size: 100 });
  const courses = coursesRes?.data || [];

  const { confirm, confirmProps } = useConfirm();

  // Tab 1: Booking open window form
  const {
    register: regBooking,
    handleSubmit: handleBookingSubmit,
    setValue: setBookingValue,
    formState: { errors: bookingErrors },
  } = useForm<BookingGateValues>({
    resolver: zodResolver(bookingGateSchema),
    defaultValues: { bookingOpenDay: 'SATURDAY', bookingOpenTime: '18:30' }
  });

  // Map settings to forms
  useEffect(() => {
    if (settings.length > 0) {
      const openDay = settings.find(s => s.settingKey === 'BOOKING_OPEN_DAY')?.settingValue || 'SATURDAY';
      const openTime = settings.find(s => s.settingKey === 'BOOKING_OPEN_TIME')?.settingValue || '18:30';
      setBookingValue('bookingOpenDay', openDay);
      setBookingValue('bookingOpenTime', openTime);
    }
  }, [settings, setBookingValue]);

  // Form Submits
  const onSaveBookingGate = (values: BookingGateValues) => {
    updateSettingMutation.mutate({
      settingKey: 'BOOKING_OPEN_DAY',
      settingValue: values.bookingOpenDay,
      description: 'Ngày mở đăng ký tự động (MONDAY - SUNDAY)'
    });
    updateSettingMutation.mutate({
      settingKey: 'BOOKING_OPEN_TIME',
      settingValue: values.bookingOpenTime,
      description: 'Giờ mở đăng ký tự động (HH:mm)'
    });
  };

  const onSaveExamConfig = (key: string, values: ExamConfigValues) => {
    const valueStr = JSON.stringify(values);
    updateSettingMutation.mutate({
      settingKey: key,
      settingValue: valueStr
    });
  };

  const onCancelNextWeek = () => {
    confirm({
      title: 'HỦY LỊCH HỌC TOÀN TUẦN SAU?',
      message: 'Chú ý: Hành động này sẽ hủy toàn bộ các ca học thực hành lái xe của tuần tới. Quỹ giờ của học viên sẽ được hoàn lại và email thông báo sẽ được gửi cho cả giảng viên và học viên. Thao tác này KHÔNG THỂ khôi phục.',
      variant: 'danger',
      confirmLabel: 'Xác nhận hủy hàng loạt',
      cancelLabel: 'Bỏ qua',
      onConfirm: async () => {
        cancelBookingsMutation.mutate();
      }
    });
  };



  const daysOfWeekOptions = [
    { label: 'Thứ Hai', value: 'MONDAY' },
    { label: 'Thứ Ba', value: 'TUESDAY' },
    { label: 'Thứ Tư', value: 'WEDNESDAY' },
    { label: 'Thứ Năm', value: 'THURSDAY' },
    { label: 'Thứ Sáu', value: 'FRIDAY' },
    { label: 'Thứ Bảy', value: 'SATURDAY' },
    { label: 'Chủ Nhật', value: 'SUNDAY' },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8">
      <div className="max-w-[1440px] mx-auto space-y-6">

        {/* Page Header */}
        <div className="border-b border-outline-variant pb-5">
          <h1 className="text-3xl font-extrabold text-on-surface tracking-tight">Cấu hình Hệ thống Chung</h1>
          <p className="text-base text-on-surface-variant mt-1">
            Điều chỉnh các cấu hình lịch mở cổng, hủy lịch học, đề thi lý thuyết và các tùy chọn tiến độ.
          </p>
        </div>

        {/* Tab Layout Container */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left Navigation Sidebar */}
          <div className="lg:col-span-3 space-y-2">
            <button
              onClick={() => setActiveTab('booking')}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl font-bold text-sm text-left transition-all ${activeTab === 'booking'
                  ? 'bg-primary text-white shadow-md'
                  : 'bg-white hover:bg-neutral-50 border border-neutral-200 text-neutral-600'
                }`}
            >
              <Calendar size={18} />
              <span>Đăng Ký & Lịch Học</span>
            </button>

            <button
              onClick={() => setActiveTab('exam')}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl font-bold text-sm text-left transition-all ${activeTab === 'exam'
                  ? 'bg-primary text-white shadow-md'
                  : 'bg-white hover:bg-neutral-50 border border-neutral-200 text-neutral-600'
                }`}
            >
              <BookOpen size={18} />
              <span>Đề Thi Lý Thuyết</span>
            </button>

          </div>

          {/* Right Main Content */}
          <div className="lg:col-span-9">

            {/* Loading Overlay */}
            {isSettingsLoading ? (
              <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-16 flex flex-col items-center justify-center gap-3">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <span className="text-sm font-semibold text-neutral-500">Đang tải cấu hình hệ thống...</span>
              </div>
            ) : (
              <>
                {/* TAB 1: BOOKING AND SCHEDULES */}
                {activeTab === 'booking' && (
                  <div className="space-y-6">
                    {/* Booking open window */}
                    <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm space-y-4">
                      <h3 className="text-lg font-extrabold text-neutral-900 flex items-center gap-2">
                        <Clock size={20} className="text-primary" />
                        Lịch mở cổng đăng ký học tự động
                      </h3>
                      <p className="text-sm text-neutral-500 leading-relaxed">
                        Cấu hình thời gian hệ thống tự động mở cổng cho học viên đăng ký các ca học thực hành lái xe của tuần sau.
                      </p>

                      <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex items-start gap-3 text-sky-850">
                        <Info className="text-sky-600 shrink-0 mt-0.5" size={18} />
                        <div className="text-xs md:text-sm leading-relaxed">
                          <span className="font-bold">Lưu ý:</span> Cấu hình mở cổng này <strong>chỉ áp dụng đối với học viên</strong> khi đăng ký lịch học. Đối với <strong>giảng viên</strong>, cổng báo bận luôn luôn mở, cho phép cập nhật hoặc thay đổi lịch dạy (báo bận/trống) bất kỳ lúc nào cho các tuần tiếp theo.
                        </div>
                      </div>

                      <form onSubmit={handleBookingSubmit(onSaveBookingGate)} className="space-y-4 pt-2">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-medium text-neutral-700">Ngày mở cổng đăng ký</label>
                            <select
                              {...regBooking('bookingOpenDay')}
                              className="w-full rounded-lg border border-neutral-350 bg-white px-3 py-2 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            >
                              {daysOfWeekOptions.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                              ))}
                            </select>
                          </div>

                          <Input
                            label="Giờ mở cổng (HH:mm)"
                            placeholder="VD: 18:30"
                            error={bookingErrors.bookingOpenTime?.message}
                            required
                            {...regBooking('bookingOpenTime')}
                          />
                        </div>

                        <div className="flex justify-end pt-2 border-t border-neutral-100">
                          <Button
                            type="submit"
                            leftIcon={<Save size={16} />}
                            loading={updateSettingMutation.isPending}
                          >
                            Lưu cấu hình mở cổng
                          </Button>
                        </div>
                      </form>
                    </div>

                    {/* Bulk Cancellation */}
                    <div className="bg-white rounded-2xl border border-rose-200 p-6 shadow-sm space-y-4 relative overflow-hidden">
                      <div className="absolute top-0 bottom-0 left-0 w-1.5 bg-rose-500" />
                      <h3 className="text-lg font-extrabold text-rose-800 flex items-center gap-2">
                        <AlertTriangle size={20} />
                        Hủy lịch học thực hành toàn tuần sau
                      </h3>
                      <p className="text-sm text-rose-700/80 leading-relaxed">
                        Hành động khẩn cấp cho phép quản lý hủy bỏ toàn bộ các lịch hẹn thực hành của học viên đã đăng ký vào tuần học tiếp theo.
                        Tất cả các đợt dùng quota giờ học sẽ tự động được hoàn lại và hệ thống sẽ tự động gửi email thông báo hủy ca học.
                      </p>

                      <div className="pt-2">
                        <Button
                          variant="warning"
                          onClick={onCancelNextWeek}
                          leftIcon={<Trash2 size={16} />}
                          loading={cancelBookingsMutation.isPending}
                        >
                          Hủy toàn bộ lịch học tuần sau
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: EXAM CONFIGURATIONS */}
                {activeTab === 'exam' && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm">
                      <h3 className="text-lg font-extrabold text-neutral-900 flex items-center gap-2 mb-2">
                        <Award size={20} className="text-primary" />
                        Cấu hình bài thi lý thuyết theo hạng bằng
                      </h3>
                      <p className="text-sm text-neutral-500 mb-6">
                        Thiết lập các tham số cho bộ sinh đề thi thử ngẫu nhiên, bao gồm số lượng câu hỏi, thời gian làm bài tối đa và số câu đạt để vượt qua kỳ thi.
                      </p>

                      {courses.length === 0 ? (
                        <div className="p-8 text-center text-neutral-500 border border-dashed border-neutral-200 rounded-xl">
                          Không tìm thấy khóa học nào để cấu hình.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {courses.map((course: any) => (
                            <CourseExamConfigCard
                              key={course.courseId}
                              course={course}
                              settings={settings}
                              onSave={onSaveExamConfig}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Confirm dialog wrapper */}
      <ConfirmDialog {...confirmProps} />
    </div>
  );
}
