import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { DollarSign, Download, TrendingUp, Award, Percent, Wallet, AlertTriangle } from 'lucide-react';
import {
  useInstructorSalaryDetail,
  useSaleSalaryDetail,
  useExportInstructorSalaryExcel,
  useExportSaleSalaryExcel,
} from '@/hooks/useVehicleTypeRequest';
import type { SalaryItemDto } from '@/types/vehicleTypeRequest';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  label: `Tháng ${i + 1}`,
  value: String(i + 1),
}));

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => ({
  label: String(currentYear - i),
  value: String(currentYear - i),
}));

function formatMoney(amount: number | undefined | null) {
  if (amount == null) return '0 đ';
  return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
}

function itemTypeIcon(type: string) {
  if (type === 'TEACHING_CENTER') return '🏢';
  if (type === 'TEACHING_PRIVATE') return '🚗';
  if (type === 'DAT_BONUS') return '🎯';
  return '💼';
}

export default function SalaryPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const location = useLocation();

  // Xác định role từ URL path: /instructor/salary → INSTRUCTOR, /sale/salary → SALE
  const isSalePage = location.pathname.includes('/sale/');
  const isInstructor = !isSalePage;

  const instructorQuery = useInstructorSalaryDetail(month, year, isInstructor);
  const saleQuery = useSaleSalaryDetail(month, year, isSalePage);
  const exportInstructorMutation = useExportInstructorSalaryExcel();
  const exportSaleMutation = useExportSaleSalaryExcel();

  const { data: salary, isLoading, error } = isInstructor ? instructorQuery : saleQuery;
  const exportMutation = isInstructor ? exportInstructorMutation : exportSaleMutation;


  const summaryCards = [
    ...(isInstructor
      ? [
          {
            icon: TrendingUp,
            label: 'Lương dạy học',
            value: salary?.totalTeachingSalary,
            color: 'from-blue-500 to-indigo-600',
            bg: 'bg-blue-50',
            text: 'text-blue-700',
          },
          {
            icon: Award,
            label: 'Thưởng DAT',
            value: salary?.totalDatBonus,
            color: 'from-emerald-500 to-teal-600',
            bg: 'bg-emerald-50',
            text: 'text-emerald-700',
          },
        ]
      : [
          {
            icon: Percent,
            label: 'Hoa hồng tư vấn',
            value: salary?.totalCommission,
            color: 'from-violet-500 to-purple-600',
            bg: 'bg-violet-50',
            text: 'text-violet-700',
          },
        ]),
    {
      icon: Wallet,
      label: 'Tổng lương',
      value: salary?.grandTotal,
      color: 'from-orange-500 to-amber-600',
      bg: 'bg-orange-50',
      text: 'text-orange-700',
      highlight: true,
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8">
      <div className="max-w-[1200px] mx-auto space-y-6">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-outline-variant pb-5">
          <div>
            <h1 className="text-3xl font-extrabold text-on-surface tracking-tight flex items-center gap-3">
              <DollarSign size={28} className="text-amber-500" />
              Chi tiết Lương
            </h1>
            <p className="text-base text-on-surface-variant mt-1">
              Xem chi tiết bảng lương và xuất báo cáo Excel theo từng tháng.
            </p>
          </div>

          {/* Month/Year Picker */}
          <div className="flex items-center gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="px-3 py-2 text-sm font-semibold border border-outline-variant rounded-xl bg-surface hover:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="px-3 py-2 text-sm font-semibold border border-outline-variant rounded-xl bg-surface hover:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
            >
              {YEARS.map((y) => (
                <option key={y.value} value={y.value}>{y.label}</option>
              ))}
            </select>
            <button
              onClick={() => exportMutation.mutate({ month, year })}
              disabled={exportMutation.isPending || isLoading || !salary}
              className="flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md hover:shadow-lg hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              <Download size={16} />
              {exportMutation.isPending ? 'Đang xuất...' : 'Xuất Excel'}
            </button>
          </div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex justify-center py-20">
            <LoadingSpinner />
          </div>
        )}

        {/* Error */}
        {error && !isLoading && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-on-surface-variant text-sm">Không có dữ liệu lương cho tháng {month}/{year}.</p>
          </div>
        )}

        {salary && !isLoading && (
          <>
            {/* Unconfirmed warning */}
            {isInstructor && salary.unconfirmedVehicleSlots > 0 && (
              <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                <AlertTriangle size={18} className="text-amber-600 flex-shrink-0" />
                <p className="text-sm text-amber-800 font-medium">
                  Có <strong>{salary.unconfirmedVehicleSlots} buổi</strong> chưa xác nhận loại xe — đang tính theo{' '}
                  <strong>Xe Trung tâm</strong> (mặc định). Vui lòng gửi yêu cầu từ lịch cá nhân nếu bạn đã dùng xe cá nhân.
                </p>
              </div>
            )}

            {/* Summary Cards */}
            <div className={`grid grid-cols-1 sm:grid-cols-${summaryCards.length} gap-4`}>
              {summaryCards.map((card) => (
                <div
                  key={card.label}
                  className={`relative overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-md p-5 ${card.highlight ? 'ring-2 ring-amber-400/40' : ''}`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${card.bg}`}>
                    <card.icon size={20} className={card.text} />
                  </div>
                  <p className="text-xs text-on-surface-variant font-medium">{card.label}</p>
                  <p className={`text-xl font-extrabold mt-1 ${card.highlight ? 'text-amber-600' : card.text}`}>
                    {formatMoney(card.value)}
                  </p>
                  {/* Gradient bar */}
                  <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${card.color} opacity-60`} />
                </div>
              ))}
            </div>

            {/* Detail Table */}
            <div className="bg-surface border border-outline-variant rounded-2xl shadow-md overflow-hidden">
              <div className="px-6 py-4 border-b border-outline-variant">
                <h2 className="font-bold text-lg text-on-surface">
                  Chi tiết tháng {month}/{year}
                </h2>
                <p className="text-sm text-on-surface-variant mt-0.5">
                  {salary.userName} · {salary.role === 'INSTRUCTOR' ? 'Giảng viên' : 'Nhân viên kinh doanh'}
                </p>
              </div>
              <div className="overflow-x-auto">
                {!salary.salaryItems || salary.salaryItems.length === 0 ? (
                  <div className="py-16 text-center text-on-surface-variant text-sm">
                    Không có dữ liệu lương trong tháng {month}/{year}.
                  </div>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="bg-surface-variant/30 text-on-surface-variant text-xs font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-3 text-left">STT</th>
                        <th className="px-6 py-3 text-left">Khóa học</th>
                        <th className="px-6 py-3 text-left">Loại khoản</th>
                        {isInstructor && <th className="px-6 py-3 text-left">Loại xe</th>}
                        <th className="px-6 py-3 text-right">Số lượng</th>
                        <th className="px-6 py-3 text-right">Đơn giá</th>
                        <th className="px-6 py-3 text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/30">
                      {salary.salaryItems.map((item: SalaryItemDto, idx: number) => (
                        <tr key={idx} className="hover:bg-surface-variant/20 transition-colors">
                          <td className="px-6 py-3 text-on-surface-variant">{idx + 1}</td>
                          <td className="px-6 py-3 font-medium text-on-surface">{item.courseName}</td>
                          <td className="px-6 py-3">
                            <span className="inline-flex items-center gap-1.5">
                              {itemTypeIcon(item.itemType)}
                              <span className="text-on-surface">{item.itemTypeLabel}</span>
                            </span>
                          </td>
                          {isInstructor && (
                            <td className="px-6 py-3">
                              {item.vehicleType ? (
                                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                  item.vehicleType === 'PRIVATE_VEHICLE'
                                    ? 'bg-violet-100 text-violet-800'
                                    : 'bg-sky-100 text-sky-800'
                                }`}>
                                  {item.vehicleType === 'PRIVATE_VEHICLE' ? '🚗 Xe CN' : '🏢 Xe TT'}
                                </span>
                              ) : (
                                <span className="text-neutral-400">—</span>
                              )}
                            </td>
                          )}
                          <td className="px-6 py-3 text-right font-semibold">{item.quantity}</td>
                          <td className="px-6 py-3 text-right text-on-surface-variant">
                            {formatMoney(item.unitRate)}
                          </td>
                          <td className="px-6 py-3 text-right font-bold text-on-surface">
                            {formatMoney(item.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-amber-50 font-extrabold border-t-2 border-amber-200">
                        <td colSpan={isInstructor ? 6 : 5} className="px-6 py-3 text-right text-amber-800 uppercase tracking-wide text-xs">
                          Tổng lương tháng {month}/{year}
                        </td>
                        <td className="px-6 py-3 text-right text-amber-700 text-base">
                          {formatMoney(salary.grandTotal)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
