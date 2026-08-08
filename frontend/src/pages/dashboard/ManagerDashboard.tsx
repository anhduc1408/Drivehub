import React, { useState, useEffect } from 'react';
import { Table, Badge, Button } from '@/components/ui';
import { Skeleton } from '@/components/ui/LoadingSpinner';
import { TableColumn } from '@/types';
import { 
  UserCheck, Gauge, TrendingUp, UserPlus, AlertTriangle, AlertCircle 
} from 'lucide-react';

interface Schedule {
  [key: string]: unknown;
  id: string;
  time: string;
  instructor: string;
  learner: string;
  vehicle: string;
  status: 'ACTIVE' | 'UPCOMING' | 'PENDING';
}

const mockSchedules: Schedule[] = [
  { id: '1', time: '08:00 - 10:00', instructor: 'Nguyễn Văn A', learner: 'Trần Thị B', vehicle: '51F-123.45', status: 'ACTIVE' },
  { id: '2', time: '09:00 - 11:00', instructor: 'Lê Hoàng C', learner: 'Phạm Văn D', vehicle: '51F-678.90', status: 'ACTIVE' },
  { id: '3', time: '10:30 - 12:30', instructor: 'Đỗ Văn E', learner: 'Ngô Thị F', vehicle: '51F-246.80', status: 'UPCOMING' },
  { id: '4', time: '13:00 - 15:00', instructor: 'Vũ Thị G', learner: 'Đặng Văn H', vehicle: '51F-135.79', status: 'PENDING' },
];

const scheduleColumns: TableColumn<Schedule>[] = [
  { key: 'time', header: 'Thời gian', render: (_, row) => <span className="font-mono text-on-surface-variant">{row.time}</span> },
  { key: 'instructor', header: 'Giáo viên', accessor: 'instructor' },
  { key: 'learner', header: 'Học viên', accessor: 'learner' },
  { key: 'vehicle', header: 'Xe', render: (_, row) => <span className="text-on-surface-variant">{row.vehicle}</span> },
  {
    key: 'status',
    header: 'Trạng thái',
    render: (_, row) => {
      switch (row.status) {
        case 'ACTIVE':
          return <Badge label="Đang chạy" variant="success" size="sm" />;
        case 'UPCOMING':
          return <Badge label="Sắp tới" variant="primary" size="sm" />;
        case 'PENDING':
          return <Badge label="Chờ xác nhận" variant="ghost" size="sm" />;
        default:
          return null;
      }
    }
  },
];

export default function ManagerDashboard() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="p-4 md:p-8 overflow-y-auto space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold text-on-surface">Quản lý vận hành</h2>
          <p className="text-base text-on-surface-variant mt-1">Tổng quan hoạt động hôm nay</p>
        </div>
        <p className="text-xs font-mono text-outline">T5, 24 Thg 10 2023</p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-outline-variant rounded-xl p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs font-medium text-on-surface-variant">Giáo viên trực</p>
            <UserCheck size={20} className="text-primary" />
          </div>
          {isLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-on-surface">24</span>
              <span className="text-xs font-medium text-on-surface-variant">/ 30</span>
            </div>
          )}
        </div>

        <div className="bg-surface border border-outline-variant rounded-xl p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs font-medium text-on-surface-variant">Hiệu suất xe</p>
            <Gauge size={20} className="text-success-600" />
          </div>
          {isLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-on-surface">86%</span>
              <span className="text-xs font-medium text-success-600 flex items-center gap-1">
                <TrendingUp size={14} /> +2%
              </span>
            </div>
          )}
        </div>

        <div className="bg-surface border border-outline-variant rounded-xl p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs font-medium text-on-surface-variant">Đăng ký mới</p>
            <UserPlus size={20} className="text-primary" />
          </div>
          {isLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-on-surface">12</span>
              <span className="text-xs font-medium text-on-surface-variant">hôm nay</span>
            </div>
          )}
        </div>

        <div className="bg-surface border border-outline-variant rounded-xl p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs font-medium text-on-surface-variant">Chờ thanh toán</p>
            <AlertTriangle size={20} className="text-warning-600" />
          </div>
          {isLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-on-surface">5</span>
              <span className="text-xs font-medium text-warning-600">hồ sơ</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Area */}
        <div className="lg:col-span-1 bg-surface border border-outline-variant rounded-xl p-6 flex flex-col">
          <h3 className="text-lg font-bold text-on-surface mb-4">Trạng thái đội xe</h3>
          <div className="flex-1 flex flex-col items-center justify-center relative min-h-[200px]">
            {/* CSS Donut Chart Placeholder */}
            <div className="w-48 h-48 rounded-full border-[16px] border-surface-variant relative flex items-center justify-center" style={{ borderTopColor: 'var(--color-primary-600)', borderRightColor: 'var(--color-primary-600)', borderBottomColor: 'var(--color-warning-500)' }}>
              <div className="text-center">
                <span className="block text-3xl font-bold text-on-surface">42</span>
                <span className="block text-xs font-medium text-on-surface-variant">Tổng xe</span>
              </div>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary"></div>
                <span>Đang sử dụng</span>
              </div>
              <span className="font-semibold">28</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-surface-variant border border-outline-variant"></div>
                <span>Trống</span>
              </div>
              <span className="font-semibold">10</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-warning-500"></div>
                <span>Bảo dưỡng</span>
              </div>
              <span className="font-semibold">4</span>
            </div>
          </div>
        </div>

        {/* Status Board */}
        <div className="lg:col-span-2 bg-surface border border-outline-variant rounded-xl flex flex-col overflow-hidden">
          <div className="p-4 border-b border-outline-variant flex justify-between items-center bg-surface-variant">
            <h3 className="text-lg font-bold text-on-surface">Điều phối giáo viên</h3>
            <Button variant="ghost" size="sm">Xem tất cả</Button>
          </div>
          {isLoading ? (
            <div className="p-4 space-y-4">
              <Skeleton variant="line" className="h-10 w-full" />
              <Skeleton variant="line" className="h-10 w-full" />
              <Skeleton variant="line" className="h-10 w-full" />
            </div>
          ) : (
            <Table columns={scheduleColumns} data={mockSchedules} rowKey="id" />
          )}
        </div>
      </div>

      {/* Alerts Section */}
      <div className="bg-error-50 border border-error-500/30 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-error-500/10 rounded-full text-error-600 mt-0.5 md:mt-0">
            <AlertCircle size={20} className="text-error-600" />
          </div>
          <div>
            <h4 className="text-base font-semibold text-error-700">Cảnh báo hệ thống</h4>
            <ul className="mt-1 space-y-1 text-sm text-error-600 list-disc list-inside">
              <li>Xe <span className="font-mono font-medium">51F-999.00</span> báo mức nhiên liệu thấp (&lt; 15%).</li>
              <li>Học viên <span className="font-medium">Lý Tiểu L</span> trễ hạn thanh toán đợt 2 (3 ngày).</li>
            </ul>
          </div>
        </div>
        <Button variant="outline" size="sm" className="bg-surface text-error-700 border-error-200 hover:bg-error-50 hover:text-error-800 hover:border-error-300">
          Xử lý ngay
        </Button>
      </div>
    </div>
  );
}
