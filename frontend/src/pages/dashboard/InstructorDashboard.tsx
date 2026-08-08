import React, { useState, useEffect } from 'react';
import { Button, Badge } from '@/components/ui';
import { Skeleton } from '@/components/ui/LoadingSpinner';
import { 
  Calendar, Users, ArrowUp, Timer, CarFront, Award, Route, Flag, GraduationCap, Fuel, Gauge, AlertTriangle, Info 
} from 'lucide-react';

export default function InstructorDashboard() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-bold text-on-surface mb-2">Lịch dạy của tôi</h2>
          <p className="text-base text-on-surface-variant flex items-center gap-2">
            <Calendar size={18} />
            Hôm nay, 24 Tháng 10, 2023
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline">
            Báo cáo sự cố
          </Button>
          <Button>
            Bắt đầu ca làm việc
          </Button>
        </div>
      </div>

      {/* Metrics Row (Bento) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-surface rounded-xl border border-outline-variant p-6 flex flex-col gap-2 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-on-surface-variant mb-2">
            <span className="text-xs font-medium uppercase tracking-wide">Học viên phụ trách</span>
            <Users size={20} className="text-on-surface-variant" />
          </div>
          {isLoading ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-on-surface">15</span>
              <span className="text-sm font-medium text-success-600 flex items-center">
                <ArrowUp size={14} className="mr-0.5" /> 2
              </span>
            </div>
          )}
        </div>
        <div className="bg-surface rounded-xl border border-outline-variant p-6 flex flex-col gap-2 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-on-surface-variant mb-2">
            <span className="text-xs font-medium uppercase tracking-wide">Giờ dạy tháng này</span>
            <Timer size={20} className="text-on-surface-variant" />
          </div>
          {isLoading ? (
            <Skeleton className="h-8 w-24 mb-2" />
          ) : (
            <>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-on-surface">72h</span>
                <span className="text-sm text-on-surface-variant">/ 120h</span>
              </div>
              <div className="w-full bg-surface-variant h-1.5 rounded-full mt-2 overflow-hidden">
                <div className="bg-primary h-full rounded-full" style={{ width: '60%' }}></div>
              </div>
            </>
          )}
        </div>
        <div className="bg-surface rounded-xl border border-outline-variant p-6 flex flex-col gap-2 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-on-surface-variant mb-2">
            <span className="text-xs font-medium uppercase tracking-wide">Trạng thái xe</span>
            <CarFront size={20} className="text-on-surface-variant" />
          </div>
          {isLoading ? (
            <Skeleton className="h-8 w-24 mb-1" />
          ) : (
            <>
              <div className="flex items-center gap-3 mt-1">
                <div className="w-3 h-3 rounded-full bg-success-500 shadow-[0_0_8px_var(--color-success-500)]"></div>
                <span className="text-xl font-bold text-on-surface">Sẵn sàng</span>
              </div>
              <span className="text-sm text-on-surface-variant mt-1">Hạng B2 - Biển số: 30G-123.45</span>
            </>
          )}
        </div>
        <div className="bg-surface rounded-xl border border-outline-variant p-6 flex flex-col gap-2 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-on-surface-variant mb-2">
            <span className="text-xs font-medium uppercase tracking-wide">Tỷ lệ đỗ (Quý này)</span>
            <Award size={20} className="text-on-surface-variant" />
          </div>
          {isLoading ? (
            <Skeleton className="h-8 w-20 mb-1" />
          ) : (
            <>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-on-surface">94%</span>
              </div>
              <span className="text-sm text-success-600 mt-1">+5% so với quý trước</span>
            </>
          )}
        </div>
      </div>

      {/* Main Grid Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Schedule Container (Spans 2 cols) */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-surface rounded-xl border border-outline-variant overflow-hidden">
            <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-variant">
              <h3 className="text-xl font-bold text-on-surface">Lịch giảng dạy hôm nay</h3>
              <Button variant="ghost" size="sm">Xem cả tuần</Button>
            </div>
            {isLoading ? (
              <div className="p-6 space-y-6">
                <Skeleton variant="line" className="h-16 w-full" />
                <Skeleton variant="line" className="h-16 w-full" />
                <Skeleton variant="line" className="h-16 w-full" />
              </div>
            ) : (
              <div className="divide-y divide-outline-variant">
                {/* Schedule Item 1 */}
                <div className="p-6 flex flex-col sm:flex-row gap-4 sm:items-center hover:bg-surface-variant transition-colors relative overflow-hidden">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-success-600"></div>
                  <div className="flex-shrink-0 w-24">
                    <div className="text-lg font-bold text-on-surface">08:00</div>
                    <div className="text-sm text-on-surface-variant">2 giờ</div>
                  </div>
                  <div className="flex-1 flex gap-4 items-center">
                    <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-800 font-semibold">
                      NA
                    </div>
                    <div>
                      <div className="text-base font-semibold text-on-surface">Nguyễn Văn A</div>
                      <div className="text-sm text-on-surface-variant flex items-center gap-1">
                        <Route size={14} /> Đường trường - Buổi 3
                      </div>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <Badge label="Đã xác nhận" variant="outline" />
                  </div>
                </div>

                {/* Schedule Item 2 */}
                <div className="p-6 flex flex-col sm:flex-row gap-4 sm:items-center hover:bg-surface-variant transition-colors relative overflow-hidden">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary"></div>
                  <div className="flex-shrink-0 w-24">
                    <div className="text-lg font-bold text-on-surface">10:30</div>
                    <div className="text-sm text-on-surface-variant">2 giờ</div>
                  </div>
                  <div className="flex-1 flex gap-4 items-center">
                    <div className="w-10 h-10 rounded-full bg-warning-50 flex items-center justify-center text-warning-800 font-semibold">
                      TB
                    </div>
                    <div>
                      <div className="text-base font-semibold text-on-surface">Trần Thị B</div>
                      <div className="text-sm text-on-surface-variant flex items-center gap-1">
                        <Flag size={14} /> Tập sa hình - Buổi 1
                      </div>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <Badge label="Đang diễn ra" variant="primary" />
                  </div>
                </div>

                {/* Schedule Item 3 */}
                <div className="p-6 flex flex-col sm:flex-row gap-4 sm:items-center hover:bg-surface-variant transition-colors relative overflow-hidden">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-outline-variant"></div>
                  <div className="flex-shrink-0 w-24">
                    <div className="text-lg font-bold text-on-surface">14:00</div>
                    <div className="text-sm text-on-surface-variant">2 giờ</div>
                  </div>
                  <div className="flex-1 flex gap-4 items-center">
                    <div className="w-10 h-10 rounded-full bg-surface-variant flex items-center justify-center text-on-surface font-semibold">
                      LM
                    </div>
                    <div>
                      <div className="text-base font-semibold text-on-surface">Lê Văn M</div>
                      <div className="text-sm text-on-surface-variant flex items-center gap-1">
                        <GraduationCap size={14} /> Ôn tập thi thử
                      </div>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <Badge label="Sắp tới" variant="ghost" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (Stacked Cards) */}
        <div className="flex flex-col gap-6">
          {/* Vehicle Card */}
          <div className="bg-surface rounded-xl border border-outline-variant overflow-hidden">
            <div className="h-32 bg-surface-variant relative">
              <img alt="Assigned training vehicle" className="w-full h-full object-cover opacity-80 mix-blend-multiply" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBqqo7fj-Ncywa-jR47QoJaZqbAjxNThKSpT89opiZyDCpyo03wB6dVnw6MqR-aP7WguxvuAkPcRqw6MfScYX2uGGTIEUenogJTchbFI9tVPI7gWel0ABDSnHuCNK6_KYzHHmo7eK0SC3rg0K4n8yWydwIf85vQMsQ7wPlDr8rHH1mmlLkTxkN6Y_5uUxjFevSZbOkkX2Sxu4EJUccV5taKDMpjnWeOpKLjlauCBxEHli698XKDcxLsjmnPXNe326_pku_KltunWuQ" />
              <div className="absolute top-4 left-4 px-2 py-1 bg-surface/90 backdrop-blur rounded text-xs font-bold text-on-surface">
                Hạng B2
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-lg font-bold text-on-surface mb-1">Toyota Vios 2023</h3>
              <p className="text-base text-on-surface-variant mb-4 font-mono">Biển số: 30G-123.45</p>
              <div className="flex justify-between items-center text-sm border-t border-outline-variant pt-4">
                <div className="flex items-center gap-2 text-on-surface-variant">
                  <Fuel size={18} />
                  <span>75%</span>
                </div>
                <div className="flex items-center gap-2 text-on-surface-variant">
                  <Gauge size={18} />
                  <span>24,500 km</span>
                </div>
              </div>
            </div>
          </div>

          {/* Progress Tracking */}
          <div className="bg-surface rounded-xl border border-outline-variant p-6 flex-1">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-on-surface">Cần lưu ý tiến độ</h3>
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-error-50 flex items-center justify-center text-error-700 mt-1 shrink-0">
                  <AlertTriangle size={16} />
                </div>
                <div>
                  <p className="text-sm font-medium text-on-surface">Phạm Thị Hoa</p>
                  <p className="text-xs text-on-surface-variant">Yếu kỹ năng lùi chuồng. Cần tăng cường thực hành sa hình buổi tới.</p>
                </div>
              </div>
              <div className="h-px bg-outline-variant w-full"></div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-warning-50 flex items-center justify-center text-warning-700 mt-1 shrink-0">
                  <Info size={16} />
                </div>
                <div>
                  <p className="text-sm font-medium text-on-surface">Vũ Đức K</p>
                  <p className="text-xs text-on-surface-variant">Đã hoàn thành lý thuyết 100%. Sẵn sàng chuyển sang thực hành DAT.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
