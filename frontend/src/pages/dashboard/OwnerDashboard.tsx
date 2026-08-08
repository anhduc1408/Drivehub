import React, { useState, useEffect } from 'react';
import { Table, Button } from '@/components/ui';
import { Skeleton } from '@/components/ui/LoadingSpinner';
import { TableColumn } from '@/types';
import { 
  Calendar, ArrowRight, Banknote, Users, TrendingUp, Percent, TrendingDown, Store, Download, AlertTriangle, ArrowUpRight 
} from 'lucide-react';
import { dashboardService, DashboardStats, RecentRegistration } from '@/services/dashboard.service';
import { useToast } from '@/hooks';

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
};

const formatCurrencyCompact = (val: number) => {
  const absoluteVal = Math.abs(val || 0);
  if (absoluteVal >= 1e9) return `₫${((val || 0) / 1e9).toFixed(1)}B`;
  if (absoluteVal >= 1e6) return `₫${((val || 0) / 1e6).toFixed(1)}M`;
  return formatCurrency(val);
};

const registrationColumns: TableColumn<RecentRegistration>[] = [
  { 
    key: 'learner', 
    header: 'Học Viên', 
    render: (_, row) => (
      <div>
        <div className="font-semibold text-neutral-800 hover:text-primary transition-colors">{row.learner}</div>
        <div className="text-xs text-neutral-500">{row.phone}</div>
      </div>
    )
  },
  { key: 'course', header: 'Gói Đào Tạo', accessor: 'course' },
  { key: 'branch', header: 'Chi Nhánh / Địa Chỉ', accessor: 'branch' },
  { 
    key: 'value', 
    header: 'Giá Trị', 
    render: (_, row) => <span className="font-mono text-neutral-800 font-bold">{formatCurrency(row.value)}</span> 
  },
  {
    key: 'status',
    header: 'Trạng Thái',
    render: (_, row) => {
      switch (row.status) {
        case 'PAID':
          return (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Đã thanh toán
            </span>
          );
        case 'DEPOSIT':
          return (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold border border-amber-200">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Đặt cọc
            </span>
          );
        case 'UNPAID':
          return (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold border border-red-200">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span> Chưa thanh toán
            </span>
          );
        default:
          return null;
      }
    }
  },
];

function ChartWrapper({ children }: { children: React.ReactNode }) {
  try {
    return <>{children}</>;
  } catch (e) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl bg-error-50 text-sm text-error-700 font-medium border border-error-200">
        Unable to generate charts.
      </div>
    );
  }
}

export default function OwnerDashboard() {
  const { error: toastError, success: toastSuccess } = useToast();
  
  // Set default state to last 30 days
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const fetchStats = async () => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const data = await dashboardService.getStats(startDate, endDate);
        if (active) {
          setStats(data);
          setIsLoading(false);
        }
      } catch (err: any) {
        if (active) {
          setIsLoading(false);
          setErrorMsg('Unable to load statistical reports. Please try again later.');
          toastError('Lỗi tải dữ liệu', 'Unable to load statistical reports. Please try again later.');
        }
      }
    };
    fetchStats();
    return () => { active = false; };
  }, [startDate, endDate, toastError]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const blob = await dashboardService.exportStats(startDate, endDate);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `bao_cao_thong_ke_${startDate}_den_${endDate}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
      toastSuccess('Xuất báo cáo thành công', 'File báo cáo đã được tải xuống.');
    } catch (err) {
      toastError('Lỗi xuất báo cáo', 'Unable to export report data. Please try again later.');
    } finally {
      setIsExporting(false);
    }
  };

  const renderGrowth = (growth: number) => {
    const isZero = growth === 0;
    const isPositive = growth > 0;
    
    if (isZero) {
      return (
        <div className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full text-neutral-500 bg-neutral-100">
          <span>Không đổi so với kỳ trước</span>
        </div>
      );
    }
    
    const Icon = isPositive ? TrendingUp : TrendingDown;
    const colorClass = isPositive ? 'text-emerald-700 bg-emerald-50' : 'text-red-600 bg-red-50';
    return (
      <div className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${colorClass}`}>
        <Icon size={14} />
        <span>{isPositive ? '+' : ''}{growth.toFixed(1)}% so với kỳ trước</span>
      </div>
    );
  };

  // Determine top performing course
  const topCourse = stats?.enrollmentsByCourse?.[0];
  const bestPerformanceValue = topCourse ? topCourse.courseName : `${stats?.totalCourses || 0} Khóa học`;
  const bestPerformanceSub = topCourse 
    ? `Chiếm ${topCourse.percentage}% tổng đăng ký` 
    : 'Đang hoạt động trên hệ thống';

  // Check if period is completely empty
  const isPeriodEmpty = !isLoading && stats && (stats.totalRevenue === 0 || stats.totalRevenue === null) && stats.totalEnrollments === 0;

  // Chart configuration parameters
  const svgWidth = 640;
  const svgHeight = 220;
  const paddingLeft = 55;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;
  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const revenueData = stats?.revenueByPeriod || [];
  const maxRevenue = Math.max(...revenueData.map(p => p.revenue), 1000000); // minimum scale

  const points = revenueData.map((item, idx) => {
    const x = paddingLeft + (revenueData.length > 1 ? (idx / (revenueData.length - 1)) * chartWidth : chartWidth / 2);
    const y = svgHeight - paddingBottom - (item.revenue / maxRevenue) * chartHeight;
    return { x, y, item, idx };
  });

  const linePath = points.length > 0
    ? `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')
    : '';

  const areaPath = points.length > 0
    ? `${linePath} L ${points[points.length - 1].x} ${svgHeight - paddingBottom} L ${points[0].x} ${svgHeight - paddingBottom} Z`
    : '';

  const gridTops = [0, 0.25, 0.5, 0.75, 1].map(pct => paddingTop + pct * chartHeight);

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-neutral-50/50">
      <div className="max-w-[1440px] mx-auto space-y-6">
        
        {/* Page Header & Date Range Controls */}
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
          <div>
            <h2 className="text-3xl font-extrabold text-neutral-900 tracking-tight">Tổng quan Chủ sở hữu</h2>
            <p className="text-sm text-neutral-500 mt-1">Chào mừng trở lại. Đây là hoạt động kinh doanh hôm nay.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full xl:w-auto">
            <div className="flex flex-wrap items-center gap-2 bg-surface p-1.5 rounded-xl border border-neutral-200/80 shadow-md w-full sm:w-auto justify-between sm:justify-start">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-neutral-100 rounded-xl">
                <Calendar size={16} className="text-neutral-500" />
                <span className="text-xs font-bold text-neutral-700">Thời gian báo cáo:</span>
              </div>
              <div className="flex items-center gap-1.5">
                <input 
                  className="border-none bg-transparent text-sm font-semibold text-neutral-800 focus:ring-0 outline-none w-28 px-1 cursor-pointer" 
                  type="date" 
                  value={startDate}
                  max={endDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
                <ArrowRight size={14} className="text-neutral-400 shrink-0" />
                <input 
                  className="border-none bg-transparent text-sm font-semibold text-neutral-800 focus:ring-0 outline-none w-28 px-1 cursor-pointer" 
                  type="date" 
                  value={endDate}
                  min={startDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <Button 
              variant="outline" 
              onClick={handleExport} 
              loading={isExporting}
              leftIcon={<Download size={16} />}
              className="font-bold px-4 h-11 self-stretch border-neutral-200 text-neutral-700 hover:bg-neutral-50 rounded-xl"
            >
              Xuất báo cáo
            </Button>
          </div>
        </div>

        {/* Global Error Banner */}
        {errorMsg && (
          <div className="flex items-center gap-3 p-4 rounded-xl border border-red-200 bg-red-50 text-red-800 shadow-md">
            <AlertTriangle className="shrink-0 text-red-600 animate-bounce" size={20} />
            <p className="text-sm font-semibold">{errorMsg}</p>
          </div>
        )}

        {/* Empty Data Banner (AF-01) */}
        {isPeriodEmpty && (
          <div className="flex items-center gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 shadow-md">
            <AlertTriangle className="shrink-0 text-amber-600" size={20} />
            <p className="text-sm font-semibold">No statistical data available for the selected period.</p>
          </div>
        )}

        {/* Metrics Row (4 Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Revenue */}
          <div className="bg-surface border border-neutral-200/80 rounded-2xl p-5 shadow-md hover:shadow-md hover:scale-[1.01] transition-all duration-200 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-4">
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Tổng Doanh Thu</span>
                <div className="bg-primary-container text-primary p-2 rounded-xl">
                  <Banknote size={20} />
                </div>
              </div>
              {isLoading ? (
                <Skeleton className="h-9 w-32 mb-3" />
              ) : (
                <div className="text-3xl font-extrabold text-neutral-900 tracking-tight mb-2" title={formatCurrency(stats?.totalRevenue || 0)}>
                  {formatCurrencyCompact(stats?.totalRevenue || 0)}
                </div>
              )}
            </div>
            {!isLoading && stats && renderGrowth(stats.revenueGrowth)}
          </div>
          
          {/* Card 2: Enrollments */}
          <div className="bg-surface border border-neutral-200/80 rounded-2xl p-5 shadow-md hover:shadow-md hover:scale-[1.01] transition-all duration-200 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-4">
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Tổng Học Viên</span>
                <div className="bg-blue-50 text-primary p-2 rounded-xl">
                  <Users size={20} />
                </div>
              </div>
              {isLoading ? (
                <Skeleton className="h-9 w-24 mb-3" />
              ) : (
                <div className="text-3xl font-extrabold text-neutral-900 tracking-tight mb-2">
                  {stats?.totalEnrollments || 0}
                </div>
              )}
            </div>
            {!isLoading && stats && renderGrowth(stats.enrollmentGrowth)}
          </div>
          
          {/* Card 3: Avg Transaction */}
          <div className="bg-surface border border-neutral-200/80 rounded-2xl p-5 shadow-md hover:shadow-md hover:scale-[1.01] transition-all duration-200 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-4">
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Giá trị giao dịch TB</span>
                <div className="bg-emerald-50 text-emerald-600 p-2 rounded-xl">
                  <Percent size={20} />
                </div>
              </div>
              {isLoading ? (
                <Skeleton className="h-9 w-28 mb-3" />
              ) : (
                <div className="text-3xl font-extrabold text-neutral-900 tracking-tight mb-2" title={formatCurrency(stats?.averageTransactionValue || 0)}>
                  {formatCurrencyCompact(stats?.averageTransactionValue || 0)}
                </div>
              )}
            </div>
            {!isLoading && stats && renderGrowth(stats.averageTransactionGrowth)}
          </div>
          
          {/* Card 4: Best Course */}
          <div className="bg-surface border border-neutral-200/80 rounded-2xl p-5 shadow-md hover:shadow-md hover:scale-[1.01] transition-all duration-200 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-4">
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Hiệu Suất Tốt Nhất</span>
                <div className="bg-amber-50 text-amber-600 p-2 rounded-xl">
                  <Store size={20} />
                </div>
              </div>
              {isLoading ? (
                <Skeleton className="h-9 w-36 mb-3" />
              ) : (
                <div className="text-lg font-extrabold text-neutral-800 line-clamp-2 leading-snug mb-2" title={bestPerformanceValue}>
                  {bestPerformanceValue}
                </div>
              )}
            </div>
            {!isLoading && stats && (
              <div className="text-xs text-neutral-500 font-semibold flex items-center gap-1 mt-1 bg-neutral-50 border border-neutral-100 rounded-lg py-0.5 px-2 w-fit">
                <ArrowUpRight size={14} className="text-amber-500" />
                <span>{bestPerformanceSub}</span>
              </div>
            )}
          </div>
        </div>

        {/* Main Grid Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          
          {/* SVG Area Line Chart (Revenue by Period) */}
          <div className="lg:col-span-8 bg-surface border border-neutral-200/80 rounded-2xl p-5 shadow-md flex flex-col justify-between">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-bold text-neutral-800">Biểu Đồ Doanh Thu</h3>
                <p className="text-xs text-neutral-400">Doanh thu thu được từ các giao dịch thành công trong kỳ</p>
              </div>
              <span className="text-xs font-bold text-neutral-500 bg-neutral-100 px-3 py-1 rounded-xl">
                {stats?.revenueByPeriod?.length || 0} cột mốc
              </span>
            </div>
            
            <ChartWrapper>
              <div className="flex-1 min-h-[250px] relative mt-2">
                {isLoading ? (
                  <div className="w-full h-full flex items-center justify-center">
                    <Skeleton className="h-full w-full rounded-xl" />
                  </div>
                ) : revenueData.length > 0 ? (
                  <>
                    <svg className="w-full h-full" viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.00" />
                        </linearGradient>
                      </defs>
                      
                      {/* Grid Lines */}
                      {gridTops.map((top, i) => (
                        <line 
                          key={i} 
                          x1={paddingLeft} 
                          y1={top} 
                          x2={svgWidth - paddingRight} 
                          y2={top} 
                          stroke="#f1f5f9" 
                          strokeDasharray={i === gridTops.length - 1 ? '0' : '4,4'}
                          strokeWidth={i === gridTops.length - 1 ? '1.5' : '1'}
                        />
                      ))}
                      
                      {/* Y-Axis Labels */}
                      <text x={paddingLeft - 10} y={paddingTop + 4} textAnchor="end" className="text-[10px] font-bold fill-neutral-400">
                        {formatCurrencyCompact(maxRevenue)}
                      </text>
                      <text x={paddingLeft - 10} y={paddingTop + chartHeight / 2 + 4} textAnchor="end" className="text-[10px] font-bold fill-neutral-400">
                        {formatCurrencyCompact(maxRevenue / 2)}
                      </text>
                      <text x={paddingLeft - 10} y={svgHeight - paddingBottom + 4} textAnchor="end" className="text-[10px] font-bold fill-neutral-400">
                        0đ
                      </text>

                      {/* Area Chart Gradient Fill */}
                      {areaPath && (
                        <path d={areaPath} fill="url(#revenueGradient)" />
                      )}

                      {/* Line Chart Path */}
                      {linePath && (
                        <path d={linePath} fill="none" stroke="#4f46e5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      )}

                      {/* Vertical highlight line on Hover */}
                      {hoveredIdx !== null && points[hoveredIdx] && (
                        <line 
                          x1={points[hoveredIdx].x} 
                          y1={paddingTop} 
                          x2={points[hoveredIdx].x} 
                          y2={svgHeight - paddingBottom} 
                          stroke="#cbd5e1" 
                          strokeWidth="1.5" 
                          strokeDasharray="4,4"
                          className="pointer-events-none"
                        />
                      )}

                      {/* Highlight Circle Dot on Hover */}
                      {hoveredIdx !== null && points[hoveredIdx] && (
                        <circle 
                          cx={points[hoveredIdx].x} 
                          cy={points[hoveredIdx].y} 
                          r="6" 
                          fill="#4f46e5" 
                          stroke="white" 
                          strokeWidth="2.5" 
                          className="pointer-events-none"
                        />
                      )}

                      {/* Mouse Interactive Rects */}
                      {points.map((pt, idx) => {
                        const stepWidth = revenueData.length > 1 ? chartWidth / (revenueData.length - 1) : chartWidth;
                        const hoverX = pt.x - stepWidth / 2;
                        return (
                          <rect
                            key={idx}
                            x={hoverX}
                            y={paddingTop}
                            width={stepWidth}
                            height={chartHeight}
                            fill="transparent"
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onMouseLeave={() => setHoveredIdx(null)}
                          />
                        );
                      })}
                    </svg>
                    
                    {/* HTML Absolute Tooltip overlay on hover */}
                    {hoveredIdx !== null && points[hoveredIdx] && (
                      <div 
                        className="absolute bg-neutral-900 text-white text-xs font-semibold rounded-xl p-2.5 shadow-xl border border-neutral-800 z-30 pointer-events-none transform -translate-x-1/2 -translate-y-full"
                        style={{ 
                          left: `${((points[hoveredIdx].x - paddingLeft) / chartWidth) * 88 + 8}%`,
                          top: `${((points[hoveredIdx].y - paddingTop) / chartHeight) * 70 + 10}%` 
                        }}
                      >
                        <div className="font-semibold text-neutral-300">
                          {(() => {
                            const dateStr = points[hoveredIdx].item.label;
                            if (dateStr.length === 10) {
                              const parts = dateStr.split('-');
                              return `${parts[2]}/${parts[1]}/${parts[0]}`;
                            }
                            return dateStr;
                          })()}
                        </div>
                        <div className="text-indigo-400 font-bold mt-1 text-sm">
                          {formatCurrency(points[hoveredIdx].item.revenue)}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm text-neutral-400 font-medium">
                    Không có dữ liệu doanh thu cho thời gian này
                  </div>
                )}
              </div>
              
              {/* X-Axis Labels */}
              {revenueData.length > 0 && (
                <div className="flex justify-between pl-[55px] pr-[15px] pt-3 text-[10px] sm:text-xs font-bold text-neutral-400">
                  {revenueData.map((item, idx) => {
                    let displayLabel = item.label;
                    if (displayLabel.length === 10) {
                      const parts = displayLabel.split('-');
                      displayLabel = `${parts[2]}/${parts[1]}`;
                    }
                    
                    const total = revenueData.length;
                    const showLabel = total <= 10 || idx === 0 || idx === total - 1 || idx % Math.ceil(total / 6) === 0;
                    
                    return (
                      <span key={item.label} className={showLabel ? '' : 'invisible'}>
                        {displayLabel}
                      </span>
                    );
                  })}
                </div>
              )}
            </ChartWrapper>
          </div>

          {/* Registration Share (Tỷ Trọng Đăng Ký Theo Khóa Học) */}
          <div className="lg:col-span-4 bg-surface border border-neutral-200/80 rounded-2xl p-5 shadow-md flex flex-col justify-between">
            <div>
              <div className="mb-6">
                <h3 className="text-lg font-bold text-neutral-800">Tỷ Trọng Đăng Ký Theo Khóa Học</h3>
                <p className="text-xs text-neutral-400">Tỷ lệ đăng ký mới phân bổ theo các gói đào tạo</p>
              </div>
              
              <ChartWrapper>
                {isLoading ? (
                  <div className="space-y-4 py-2">
                    <Skeleton className="h-8 w-full rounded-xl" />
                    <Skeleton className="h-8 w-full rounded-xl" />
                    <Skeleton className="h-8 w-full rounded-xl" />
                  </div>
                ) : stats?.enrollmentsByCourse && stats.enrollmentsByCourse.length > 0 ? (
                  <div className="space-y-4">
                    {stats.enrollmentsByCourse.slice(0, 5).map((item, idx) => {
                      const bgClasses = ['bg-primary', 'bg-indigo-400', 'bg-primary', 'bg-teal-500', 'bg-neutral-400'];
                      const bgClass = bgClasses[idx % bgClasses.length];
                      
                      return (
                        <div key={item.courseName} className="space-y-1.5 p-3 rounded-xl border border-neutral-50 hover:bg-neutral-50/50 transition-colors duration-150">
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-sm font-bold text-neutral-700 truncate" title={item.courseName}>
                              {item.courseName}
                            </span>
                            <span className="font-semibold text-neutral-500 text-xs shrink-0 bg-neutral-100 px-2 py-0.5 rounded">
                              {item.count} HV ({item.percentage}%)
                            </span>
                          </div>
                          <div className="w-full bg-neutral-100 rounded-full h-2.5 overflow-hidden">
                            <div 
                              className={`${bgClass} h-full rounded-full transition-all duration-1000 ease-out`} 
                              style={{ width: `${item.percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                    {stats.enrollmentsByCourse.length > 5 && (
                      <div className="text-right text-[10px] font-bold text-neutral-400 pt-2 border-t border-neutral-100 uppercase tracking-wider">
                        + {stats.enrollmentsByCourse.length - 5} gói đào tạo khác
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 text-sm text-neutral-400 font-medium">
                    Không có dữ liệu đăng ký khóa học
                  </div>
                )}
              </ChartWrapper>
            </div>
            
            {!isLoading && stats?.enrollmentsByCourse && stats.enrollmentsByCourse.length > 0 && (
              <div className="mt-4 pt-4 border-t border-neutral-100 flex justify-between items-center text-xs font-bold text-neutral-500">
                <span>Tổng số khóa học đang chạy:</span>
                <span className="text-primary font-extrabold text-sm bg-primary-container border border-indigo-100 px-2.5 py-0.5 rounded-xl">
                  {stats.totalCourses}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity Table */}
        <div className="bg-surface border border-neutral-200/80 rounded-2xl shadow-md overflow-hidden">
          <div className="p-5 border-b border-neutral-200/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-neutral-50/40">
            <div>
              <h3 className="text-lg font-bold text-neutral-800">Đăng Ký Giá Trị Cao Mới Nhất</h3>
              <p className="text-xs text-neutral-400 mt-0.5">Danh sách học viên đăng ký có giá trị lớn nhất trong kỳ báo cáo</p>
            </div>
          </div>
          {isLoading ? (
            <div className="p-5 space-y-4">
              <Skeleton variant="line" className="h-10 w-full" />
              <Skeleton variant="line" className="h-10 w-full" />
              <Skeleton variant="line" className="h-10 w-full" />
            </div>
          ) : stats?.recentRegistrations && stats.recentRegistrations.length > 0 ? (
            <Table columns={registrationColumns} data={stats.recentRegistrations} rowKey="id" />
          ) : (
            <div className="text-center py-16 text-sm text-neutral-400 font-medium bg-surface">
              Không có dữ liệu đăng ký trong khoảng thời gian này
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
