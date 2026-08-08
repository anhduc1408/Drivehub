import React, { useState, useEffect } from 'react';
import { Table, Badge, Button } from '@/components/ui';
import { Skeleton } from '@/components/ui/LoadingSpinner';
import { TableColumn } from '@/types';
import { 
  CalendarDays, ArrowRight, UserPlus, TrendingUp, UserCheck, PieChart, Wallet, Filter 
} from 'lucide-react';

interface Lead {
  [key: string]: unknown;
  id: string;
  name: string;
  course: string;
  source: string;
  status: 'NEW' | 'CONTACTED' | 'REGISTERED';
}

const mockLeads: Lead[] = [
  { id: '1', name: 'Nguyễn Văn An', course: 'Hạng B2', source: 'Facebook Ads', status: 'NEW' },
  { id: '2', name: 'Trần Thị Bích', course: 'Hạng B1', source: 'Website', status: 'CONTACTED' },
  { id: '3', name: 'Lê Hoàng Nam', course: 'Hạng C', source: 'Giới thiệu', status: 'REGISTERED' },
  { id: '4', name: 'Phạm Quang Huy', course: 'Hạng B2', source: 'Zalo ZOA', status: 'NEW' },
];

const leadColumns: TableColumn<Lead>[] = [
  { key: 'name', header: 'Tên học viên', accessor: 'name' },
  { key: 'course', header: 'Khóa học', accessor: 'course' },
  { key: 'source', header: 'Nguồn', accessor: 'source' },
  {
    key: 'status',
    header: 'Trạng thái',
    render: (_, row) => {
      switch (row.status) {
        case 'NEW':
          return <Badge label="Mới" variant="warning" />;
        case 'CONTACTED':
          return <Badge label="Đã tư vấn" variant="primary" />;
        case 'REGISTERED':
          return <Badge label="Đã đăng ký" variant="success" />;
        default:
          return null;
      }
    }
  },
];

export default function SaleDashboard() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
      {/* Hero Section */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-on-surface">Quản lý Tuyển sinh</h1>
          <p className="text-base text-on-surface-variant mt-1">Tổng quan tình hình kinh doanh và nguồn lực hiện tại.</p>
        </div>
        {/* Date Range Filter */}
        <div className="flex items-center bg-surface border border-outline-variant rounded-xl p-1 shadow-md">
          <div className="flex items-center px-3 py-2 border-r border-outline-variant cursor-pointer hover:bg-surface-variant transition-colors rounded-l-md gap-2">
            <CalendarDays size={18} className="text-on-surface-variant" />
            <span className="text-sm text-on-surface">01/10/2023</span>
          </div>
          <div className="flex items-center px-3 py-2 cursor-pointer hover:bg-surface-variant transition-colors rounded-r-md gap-2">
            <ArrowRight size={18} className="text-on-surface-variant" />
            <span className="text-sm text-on-surface">31/10/2023</span>
          </div>
        </div>
      </section>

      {/* Metrics Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Metric 1 */}
        <div className="bg-surface rounded-xl border border-outline-variant p-6 flex flex-col relative overflow-hidden group hover:-translate-y-1 transition-transform duration-200">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>
          <div className="flex justify-between items-start mb-4">
            <span className="text-xs font-medium text-on-surface-variant uppercase tracking-wider">Leads Mới</span>
            <div className="p-1.5 bg-primary-container rounded-lg text-primary-700">
              <UserPlus size={20} />
            </div>
          </div>
          {isLoading ? (
            <Skeleton className="h-10 w-24" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-on-surface">85</span>
              <span className="text-xs font-medium text-success-700 flex items-center bg-success-50 px-2 py-0.5 rounded-full gap-1">
                <TrendingUp size={14} /> +12%
              </span>
            </div>
          )}
        </div>
        
        {/* Metric 2 */}
        <div className="bg-surface rounded-xl border border-outline-variant p-6 flex flex-col relative overflow-hidden group hover:-translate-y-1 transition-transform duration-200">
          <div className="absolute top-0 left-0 w-1 h-full bg-warning-500"></div>
          <div className="flex justify-between items-start mb-4">
            <span className="text-xs font-medium text-on-surface-variant uppercase tracking-wider">Đăng ký mới</span>
            <div className="p-1.5 bg-warning-50 rounded-lg text-warning-700">
              <UserCheck size={20} />
            </div>
          </div>
          {isLoading ? (
            <Skeleton className="h-10 w-24" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-on-surface">32</span>
              <span className="text-xs font-medium text-success-700 flex items-center bg-success-50 px-2 py-0.5 rounded-full gap-1">
                <TrendingUp size={14} /> +5%
              </span>
            </div>
          )}
        </div>

        {/* Metric 3 */}
        <div className="bg-surface rounded-xl border border-outline-variant p-6 flex flex-col relative overflow-hidden group hover:-translate-y-1 transition-transform duration-200">
          <div className="flex justify-between items-start mb-4">
            <span className="text-xs font-medium text-on-surface-variant uppercase tracking-wider">Tỷ lệ chuyển đổi</span>
            <div className="p-1.5 bg-primary-container rounded-lg text-primary-700">
              <PieChart size={20} />
            </div>
          </div>
          {isLoading ? (
            <Skeleton className="h-10 w-24" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-on-surface">37.6%</span>
              <span className="text-xs font-medium text-on-surface-variant">avg</span>
            </div>
          )}
        </div>

        {/* Metric 4 */}
        <div className="bg-surface rounded-xl border border-outline-variant p-6 flex flex-col relative overflow-hidden group hover:-translate-y-1 transition-transform duration-200">
          <div className="flex justify-between items-start mb-4">
            <span className="text-xs font-medium text-on-surface-variant uppercase tracking-wider">Doanh số dự kiến</span>
            <div className="p-1.5 bg-primary-container rounded-lg text-primary-700">
              <Wallet size={20} />
            </div>
          </div>
          {isLoading ? (
            <Skeleton className="h-10 w-32" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-on-surface">850M</span>
              <span className="text-xs font-medium text-on-surface-variant">VNĐ</span>
            </div>
          )}
        </div>
      </section>

      {/* Main Content Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-8">
        {/* Left Column (Wide: 8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Sales Funnel Chart */}
          <div className="bg-surface rounded-xl border border-outline-variant p-6 flex flex-col">
            <h3 className="text-lg font-bold text-on-surface mb-6 flex items-center gap-2">
              <Filter size={20} className="text-primary" />
              Phễu khách hàng
            </h3>
            <div className="flex-1 flex flex-col justify-center space-y-4 px-8">
              {isLoading ? (
                <div className="space-y-4 py-4">
                  <Skeleton variant="line" className="h-10 w-full" />
                  <Skeleton variant="line" className="h-10 w-3/4" />
                  <Skeleton variant="line" className="h-10 w-1/2" />
                  <Skeleton variant="line" className="h-10 w-1/3" />
                </div>
              ) : (
                <>
                  {/* Stage 1 */}
                  <div className="flex items-center gap-4">
                    <div className="w-24 text-right text-sm text-on-surface-variant">Tiếp cận</div>
                    <div className="flex-1 h-10 bg-surface-variant rounded-r-md relative group">
                      <div className="absolute top-0 left-0 h-full bg-primary-200 rounded-r-md flex items-center px-4" style={{ width: '100%' }}>
                        <span className="text-sm text-primary-900 font-medium">85 Leads</span>
                      </div>
                    </div>
                  </div>
                  {/* Stage 2 */}
                  <div className="flex items-center gap-4">
                    <div className="w-24 text-right text-sm text-on-surface-variant">Tư vấn</div>
                    <div className="flex-1 h-10 bg-surface-variant rounded-r-md relative">
                      <div className="absolute top-0 left-0 h-full bg-primary-300 rounded-r-md flex items-center px-4" style={{ width: '75%' }}>
                        <span className="text-sm text-primary-900 font-medium">64</span>
                      </div>
                    </div>
                  </div>
                  {/* Stage 3 */}
                  <div className="flex items-center gap-4">
                    <div className="w-24 text-right text-sm text-on-surface-variant">Đăng ký</div>
                    <div className="flex-1 h-10 bg-surface-variant rounded-r-md relative">
                      <div className="absolute top-0 left-0 h-full bg-primary-500 rounded-r-md flex items-center px-4" style={{ width: '45%' }}>
                        <span className="text-sm text-white font-medium">38</span>
                      </div>
                    </div>
                  </div>
                  {/* Stage 4 */}
                  <div className="flex items-center gap-4">
                    <div className="w-24 text-right text-sm text-on-surface-variant">Hoàn tất học phí</div>
                    <div className="flex-1 h-10 bg-surface-variant rounded-r-md relative">
                      <div className="absolute top-0 left-0 h-full bg-primary-700 rounded-r-md flex items-center px-4" style={{ width: '37%' }}>
                        <span className="text-sm text-white font-medium">32</span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Latest Leads Table */}
          <div className="bg-surface rounded-xl border border-outline-variant flex flex-col overflow-hidden">
            <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-variant">
              <h3 className="text-lg font-bold text-on-surface">Khách hàng mới nhất</h3>
              <Button variant="ghost" size="sm">Xem tất cả</Button>
            </div>
            {isLoading ? (
              <div className="p-6 space-y-4">
                <Skeleton variant="line" className="h-10 w-full" />
                <Skeleton variant="line" className="h-10 w-full" />
                <Skeleton variant="line" className="h-10 w-full" />
              </div>
            ) : (
              <Table columns={leadColumns} data={mockLeads} rowKey="id" />
            )}
          </div>
        </div>

        {/* Right Column (Narrow: 4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Monthly Goal */}
          <div className="bg-surface rounded-xl border border-outline-variant p-6 flex flex-col items-center text-center">
            <h3 className="text-lg font-bold text-on-surface w-full text-left mb-6">Mục tiêu tháng này</h3>
            <div className="relative w-40 h-40 rounded-full flex items-center justify-center mb-4 shadow-inner circular-progress" style={{ '--progress': '78%', background: 'conic-gradient(var(--color-primary-600) var(--progress), var(--color-surface-variant) 0deg)' } as any}>
              <div className="w-32 h-32 bg-surface rounded-full flex flex-col items-center justify-center shadow-md">
                <span className="text-4xl font-bold text-primary">78%</span>
                <span className="text-xs font-medium text-on-surface-variant">Đạt chỉ tiêu</span>
              </div>
            </div>
            <div className="flex justify-between w-full px-4 pt-4 border-t border-outline-variant mt-2">
              <div className="flex flex-col items-start">
                <span className="text-xs font-medium text-on-surface-variant">Thực tế</span>
                <span className="text-xl font-bold text-on-surface">32</span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-xs font-medium text-on-surface-variant">Mục tiêu</span>
                <span className="text-xl font-bold text-on-surface">45</span>
              </div>
            </div>
          </div>

          {/* Consultation Schedule */}
          <div className="bg-surface rounded-xl border border-outline-variant p-6 flex flex-col flex-1">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-on-surface">Lịch hẹn tư vấn hôm nay</h3>
              <CalendarDays size={20} className="text-on-surface-variant" />
            </div>
            <div className="space-y-4">
              {/* Item 1 */}
              <div className="flex gap-4 items-start p-3 rounded-xl hover:bg-surface-variant transition-colors group cursor-pointer border border-transparent hover:border-outline-variant">
                <div className="w-16 flex flex-col text-right pt-1">
                  <span className="text-sm font-semibold text-primary">09:00</span>
                  <span className="text-xs font-medium text-on-surface-variant">Sáng</span>
                </div>
                <div className="w-px bg-outline-variant group-hover:bg-primary transition-colors h-10 mt-1"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-on-surface">Hoàng Văn Thái</p>
                  <p className="text-xs text-on-surface-variant">Tư vấn B2 - Tại văn phòng</p>
                </div>
              </div>
              {/* Item 2 */}
              <div className="flex gap-4 items-start p-3 rounded-xl hover:bg-surface-variant transition-colors group cursor-pointer border border-transparent hover:border-outline-variant">
                <div className="w-16 flex flex-col text-right pt-1">
                  <span className="text-sm font-semibold text-primary">10:30</span>
                  <span className="text-xs font-medium text-on-surface-variant">Sáng</span>
                </div>
                <div className="w-px bg-outline-variant group-hover:bg-primary transition-colors h-10 mt-1"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-on-surface">Đinh Thu Thủy</p>
                  <p className="text-xs text-on-surface-variant">Tư vấn B1 - Qua điện thoại</p>
                </div>
              </div>
              {/* Item 3 */}
              <div className="flex gap-4 items-start p-3 rounded-xl hover:bg-surface-variant transition-colors group cursor-pointer border border-transparent hover:border-outline-variant">
                <div className="w-16 flex flex-col text-right pt-1">
                  <span className="text-sm font-semibold text-primary">14:00</span>
                  <span className="text-xs font-medium text-on-surface-variant">Chiều</span>
                </div>
                <div className="w-px bg-outline-variant group-hover:bg-primary transition-colors h-10 mt-1"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-on-surface">Vũ Đức Mạnh</p>
                  <p className="text-xs text-on-surface-variant">Nộp hồ sơ Hạng C</p>
                </div>
              </div>
            </div>
            <Button variant="ghost" className="w-full mt-auto pt-4 text-primary hover:text-primary-600">
              + Thêm lịch hẹn mới
            </Button>
          </div>
        </div>
      </section>

      {/* Bottom padding for scroll */}
      <div className="h-8"></div>
    </div>
  );
}
