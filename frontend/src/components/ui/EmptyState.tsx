import { PackageOpen, SearchX, AlertCircle, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './Button';

// ============================================================
// EMPTY STATE COMPONENT
// ============================================================

interface EmptyStateProps {
  icon?: React.ReactNode;
  message?: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function EmptyState({
  icon,
  message = 'Không có dữ liệu',
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-12 text-center', className)}>
      <span className="text-on-surface-variant/50">
        {icon || <PackageOpen size={48} strokeWidth={1.5} />}
      </span>
      <div>
        <p className="text-sm font-medium text-on-surface-variant">{message}</p>
        {description && <p className="mt-1 text-xs text-on-surface-variant">{description}</p>}
      </div>
      {action && (
        <Button size="sm" variant="outline" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}

// ============================================================
// ERROR STATE COMPONENT
// ============================================================

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Đã xảy ra lỗi',
  message = 'Không thể tải dữ liệu. Vui lòng thử lại.',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-12 text-center', className)}>
      <span className="text-error-500">
        <AlertCircle size={48} strokeWidth={1.5} />
      </span>
      <div>
        <p className="text-sm font-semibold text-on-surface">{title}</p>
        <p className="mt-1 text-xs text-on-surface-variant">{message}</p>
      </div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Thử lại
        </Button>
      )}
    </div>
  );
}

// ============================================================
// NO SEARCH RESULTS
// ============================================================

export function NoSearchResults({
  query,
  onClear,
}: {
  query?: string;
  onClear?: () => void;
}) {
  return (
    <EmptyState
      icon={<SearchX size={48} strokeWidth={1.5} />}
      message={query ? `Không tìm thấy kết quả cho "${query}"` : 'Không tìm thấy kết quả'}
      description="Hãy thử tìm kiếm với từ khóa khác"
      action={onClear ? { label: 'Xóa tìm kiếm', onClick: onClear } : undefined}
    />
  );
}
