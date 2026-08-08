import { cn } from '@/lib/utils';

// ============================================================
// LOADING SPINNER COMPONENT
// ============================================================

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  center?: boolean;
  label?: string;
  className?: string;
}

const spinnerSizes = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-2',
  lg: 'h-12 w-12 border-[3px]',
};

export function LoadingSpinner({ size = 'md', center = false, label, className }: LoadingSpinnerProps) {
  return (
    <div
      role="status"
      aria-label={label || 'Đang tải...'}
      className={cn('flex flex-col items-center gap-2', center && 'justify-center', className)}
    >
      <span
        className={cn(
          'animate-spin rounded-full border-outline-variant border-t-primary',
          spinnerSizes[size],
        )}
      />
      {label && <span className="text-sm text-on-surface-variant">{label}</span>}
    </div>
  );
}

// ============================================================
// PAGE LOADING - Full screen loader
// ============================================================

export function PageLoading({ label = 'Đang tải...' }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-variant">
      <LoadingSpinner size="lg" label={label} />
    </div>
  );
}

// ============================================================
// SKELETON LOADER
// ============================================================

interface SkeletonProps {
  className?: string;
  variant?: 'line' | 'circle' | 'rect';
}

export function Skeleton({ className, variant = 'rect' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-surface-variant',
        variant === 'circle' && 'rounded-full',
        variant === 'line' && 'rounded h-4 w-full',
        variant === 'rect' && 'rounded-xl',
        className,
      )}
    />
  );
}
