import React, { useState, useEffect } from 'react';
import { Badge, Button } from '@/components/ui';
import { Skeleton } from '@/components/ui/LoadingSpinner';
import { 
  CalendarClock, Wallet, FileText, Timer, User, CheckCircle2, TrendingUp, 
  Check, Gamepad2, Route, ArrowRight, BookOpen, Video, MapPin, CalendarDays, Calendar 
} from 'lucide-react';

export default function LearnerDashboard() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="max-w-6xl mx-auto space-y-8 p-4 md:p-8">
      {/* Page Header */}
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-bold text-on-surface">Tiến độ học tập</h2>
        <p className="text-base text-on-surface-variant">Chào mừng trở lại, Nguyễn Văn A. Cùng xem tiến độ hôm nay.</p>
      </div>

      {/* Metrics Row (Bento Style) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Upcoming Class */}
        <div className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col gap-4 shadow-md hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <div className="w-10 h-10 rounded-xl bg-primary-container flex items-center justify-center text-primary-700">
              <CalendarClock size={20} />
            </div>
            <Badge label="Hôm nay" variant="primary" size="sm" />
          </div>
          <div>
            <p className="text-xs font-semibold text-on-surface-variant mb-1 uppercase tracking-wider">Lớp sắp tới</p>
            {isLoading ? (
              <Skeleton className="h-8 w-32 mb-1" />
            ) : (
              <h3 className="text-xl font-bold text-on-surface">14:00 - 16:00</h3>
            )}
            <p className="text-sm text-on-surface-variant mt-1 flex items-center gap-1">
              <User size={16} /> GV. Trần Bình
            </p>
          </div>
        </div>

        {/* Metric 2: Tuition Status */}
        <div className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col gap-4 shadow-md hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <div className="w-10 h-10 rounded-xl bg-success-50 text-success-700 flex items-center justify-center">
              <Wallet size={20} />
            </div>
            <span className="text-success-700 text-xs font-semibold flex items-center gap-1">
              <CheckCircle2 size={14} /> Đã thanh toán
            </span>
          </div>
          <div>
            <p className="text-xs font-semibold text-on-surface-variant mb-1 uppercase tracking-wider">Học phí</p>
            {isLoading ? (
              <Skeleton className="h-8 w-24 mb-1" />
            ) : (
              <h3 className="text-xl font-bold text-on-surface">Hoàn tất</h3>
            )}
            <p className="text-sm text-on-surface-variant mt-1">Gói B2 Tiêu chuẩn</p>
          </div>
        </div>

        {/* Metric 3: Mock Test Score */}
        <div className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col gap-4 shadow-md hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <div className="w-10 h-10 rounded-xl bg-primary-container flex items-center justify-center text-primary-700">
              <FileText size={20} />
            </div>
            <span className="text-primary-700 text-xs font-semibold flex items-center gap-1">
              <TrendingUp size={14} /> +2đ
            </span>
          </div>
          <div>
            <p className="text-xs font-semibold text-on-surface-variant mb-1 uppercase tracking-wider">Điểm thi thử (Gần nhất)</p>
            {isLoading ? (
              <Skeleton className="h-8 w-16 mb-2" />
            ) : (
              <div className="flex items-end gap-2">
                <h3 className="text-2xl font-bold text-on-surface">32</h3>
                <span className="text-sm text-on-surface-variant mb-1">/ 35</span>
              </div>
            )}
            <div className="w-full bg-surface-variant h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-primary h-full rounded-full" style={{ width: '90%' }}></div>
            </div>
          </div>
        </div>

        {/* Metric 4: Practice Hours Remaining */}
        <div className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col gap-4 shadow-md hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <div className="w-10 h-10 rounded-xl bg-warning-50 text-warning-700 flex items-center justify-center">
              <Timer size={20} />
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-on-surface-variant mb-1 uppercase tracking-wider">Giờ thực hành còn lại</p>
            {isLoading ? (
              <Skeleton className="h-8 w-16 mb-1" />
            ) : (
              <div className="flex items-end gap-2">
                <h3 className="text-2xl font-bold text-on-surface">12</h3>
                <span className="text-sm text-on-surface-variant mb-1">giờ</span>
              </div>
            )}
            <p className="text-sm text-on-surface-variant mt-1">Tổng: 24 giờ</p>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Learning Journey & Documents */}
        <div className="lg:col-span-2 space-y-8">
          {/* Learning Journey Stepper */}
          <div className="bg-surface border border-outline-variant rounded-xl p-6 shadow-md">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-on-surface">Hành trình học lái</h3>
              <Button variant="ghost" size="sm" rightIcon={<ArrowRight size={16} />}>
                Chi tiết
              </Button>
            </div>
            <div className="relative">
              {isLoading ? (
                <div className="space-y-6">
                  <Skeleton variant="line" className="h-24 w-full" />
                  <Skeleton variant="line" className="h-24 w-full" />
                  <Skeleton variant="line" className="h-24 w-full" />
                </div>
              ) : (
                <>
                  {/* Connecting Line */}
                  <div className="absolute left-6 top-10 bottom-10 w-0.5 bg-outline-variant z-0"></div>
                  
                  {/* Step 1: Completed */}
                  <div className="relative z-10 flex gap-6 mb-8 group">
                    <div className="flex flex-col items-center">
                      <div className="w-12 h-12 rounded-full bg-success-600 text-white flex items-center justify-center border-4 border-white z-10">
                        <Check size={20} />
                      </div>
                    </div>
                    <div className="flex-1 bg-surface-variant border border-outline-variant rounded-xl p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="text-base font-semibold text-on-surface">Lý thuyết & Luật GTĐB</h4>
                        <Badge label="Hoàn thành" variant="success" size="sm" />
                      </div>
                      <p className="text-sm text-on-surface-variant">Đã học xong 600 câu hỏi trắc nghiệm và 120 tình huống mô phỏng.</p>
                    </div>
                  </div>

                  {/* Step 2: In Progress (Active) */}
                  <div className="relative z-10 flex gap-6 mb-8 group">
                    <div className="flex flex-col items-center">
                      <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center border-4 border-white z-10 shadow-[0_0_0_4px_var(--color-primary-container)]">
                        <Gamepad2 size={20} />
                      </div>
                    </div>
                    <div className="flex-1 bg-primary-50 text-primary-900 rounded-xl p-4 border border-primary/20">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="text-base font-semibold">Thực hành Cabin Mô phỏng</h4>
                        <Badge label="Đang học" variant="primary" size="sm" />
                      </div>
                      <p className="text-sm opacity-90 mb-4">Hoàn thành 2/3 giờ theo quy định.</p>
                      <div className="w-full bg-primary-200 h-2 rounded-full overflow-hidden">
                        <div className="bg-primary h-full rounded-full" style={{ width: '66%' }}></div>
                      </div>
                    </div>
                  </div>

                  {/* Step 3: Upcoming */}
                  <div className="relative z-10 flex gap-6 group">
                    <div className="flex flex-col items-center">
                      <div className="w-12 h-12 rounded-full bg-surface-variant text-on-surface-variant flex items-center justify-center border-4 border-white z-10">
                        <Route size={20} />
                      </div>
                    </div>
                    <div className="flex-1 bg-surface border border-outline-variant border-dashed rounded-xl p-4 opacity-70">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="text-base font-semibold text-on-surface">Thực hành Sa hình & Đường trường</h4>
                        <Badge label="Sắp tới" variant="secondary" size="sm" />
                      </div>
                      <p className="text-sm text-on-surface-variant">Dự kiến bắt đầu vào 15/11/2023.</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Documents Quick Access */}
          <div>
            <h3 className="text-lg font-bold text-on-surface mb-4">Tài liệu tham khảo</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <a className="flex items-center gap-4 bg-surface border border-outline-variant p-4 rounded-xl hover:bg-surface-variant hover:border-primary/50 transition-all group" href="#">
                <div className="w-10 h-10 rounded bg-warning-50 text-warning-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <BookOpen size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-on-surface">600 Câu hỏi Lý thuyết</h4>
                  <p className="text-xs text-on-surface-variant">Cập nhật 2023 • PDF</p>
                </div>
              </a>
              <a className="flex items-center gap-4 bg-surface border border-outline-variant p-4 rounded-xl hover:bg-surface-variant hover:border-primary/50 transition-all group" href="#">
                <div className="w-10 h-10 rounded bg-success-50 text-success-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Video size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-on-surface">Video 120 Tình huống</h4>
                  <p className="text-xs text-on-surface-variant">Phần mềm mô phỏng</p>
                </div>
              </a>
            </div>
          </div>
        </div>

        {/* Right Column: Upcoming Lessons */}
        <div className="lg:col-span-1">
          <div className="bg-surface border border-outline-variant rounded-xl p-6 shadow-md h-full flex flex-col">
            <h3 className="text-lg font-bold text-on-surface mb-6">Lịch học sắp tới</h3>
            <div className="flex-1 flex flex-col gap-4">
              {/* Lesson Card 1 */}
              <div className="border-l-4 border-primary bg-primary-50 rounded-r-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <div className="bg-surface px-2 py-1 rounded text-xs font-semibold text-on-surface-variant">14:00 - 16:00</div>
                  <span className="text-primary text-xs font-bold">Hôm nay</span>
                </div>
                <h4 className="text-base font-semibold text-on-surface mb-1">Thực hành Cabin (Bài 3)</h4>
                <p className="text-sm text-on-surface-variant flex items-center gap-1 mb-3">
                  <MapPin size={16} /> Phòng Mô phỏng 02
                </p>
                <div className="flex gap-2">
                  <Button size="sm" className="flex-1">Tham gia</Button>
                  <Button size="sm" variant="outline" className="px-3" title="Dời lịch" leftIcon={<CalendarDays size={16} />} />
                </div>
              </div>

              {/* Lesson Card 2 */}
              <div className="border-l-4 border-outline-variant bg-surface-variant rounded-r-lg p-4 border-y border-r border-outline-variant">
                <div className="flex justify-between items-start mb-2">
                  <div className="bg-surface px-2 py-1 rounded text-xs font-semibold text-on-surface-variant">08:00 - 10:00</div>
                  <span className="text-on-surface-variant text-xs font-semibold">15/11</span>
                </div>
                <h4 className="text-base font-semibold text-on-surface mb-1">Thực hành Sa hình (Bài 1)</h4>
                <p className="text-sm text-on-surface-variant flex items-center gap-1 mb-3">
                  <User size={16} /> GV. Lê Văn B
                </p>
                <Button variant="outline" size="sm" fullWidth>Xem chi tiết</Button>
              </div>

              {/* Empty State */}
              <div className="mt-auto pt-6 text-center text-on-surface-variant">
                <Calendar size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">Không có lịch học nào khác trong tuần này.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
