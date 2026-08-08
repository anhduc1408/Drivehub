import { useAuthStore } from '@/store';
import { ROLE_LABELS, ROLE_COLORS } from '@/constants';
import { cn } from '@/lib/utils';

// ============================================================
// DASHBOARD PAGE
// ============================================================

interface StatCard {
  label: string;
  value: string;
  sub?: string;
  color: string;
}

const STAT_CARDS: StatCard[] = [
  { label: 'Tổng học viên', value: '—', sub: 'đang tải...', color: 'bg-primary-container text-primary-700' },
  { label: 'Lớp đang học', value: '—', sub: 'đang tải...', color: 'bg-success-50 text-success-700' },
  { label: 'Đặt lịch hôm nay', value: '—', sub: 'đang tải...', color: 'bg-warning-50 text-warning-700' },
  { label: 'Doanh thu tháng', value: '—', sub: 'đang tải...', color: 'bg-primary-100 text-primary-900' },
];

export default function DashboardPage() {
  const { user, roles } = useAuthStore();

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-on-surface">
          Xin chào, {user?.fullName?.split(' ').pop() || 'bạn'} 👋
        </h1>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <p className="text-sm text-on-surface-variant">Hôm nay tổng quan hệ thống của bạn:</p>
          {roles.map((r) => (
            <span
              key={r}
              className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', ROLE_COLORS[r] || 'bg-surface-variant text-on-surface-variant')}
            >
              {ROLE_LABELS[r] || r}
            </span>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STAT_CARDS.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-outline-variant bg-surface p-5 shadow-md"
          >
            <p className="text-sm text-on-surface-variant">{stat.label}</p>
            <p className={cn('mt-1 text-3xl font-bold', stat.color.split(' ')[1])}>{stat.value}</p>
            {stat.sub && <p className="mt-1 text-xs text-on-surface-variant">{stat.sub}</p>}
          </div>
        ))}
      </div>

      {/* Placeholder charts area */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-outline-variant bg-surface p-6 shadow-md">
          <h2 className="mb-4 text-sm font-semibold text-on-surface">Doanh thu theo tháng</h2>
          <div className="flex h-48 items-center justify-center rounded-xl bg-surface-variant text-sm text-on-surface-variant">
            Biểu đồ sẽ được tích hợp sau
          </div>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface p-6 shadow-md">
          <h2 className="mb-4 text-sm font-semibold text-on-surface">Học viên mới</h2>
          <div className="flex h-48 items-center justify-center rounded-xl bg-surface-variant text-sm text-on-surface-variant">
            Biểu đồ sẽ được tích hợp sau
          </div>
        </div>
      </div>
    </div>
  );
}
