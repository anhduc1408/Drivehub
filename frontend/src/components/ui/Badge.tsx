import { cn } from '@/lib/utils';
import type { Variant, Size } from '@/types';

// ============================================================
// BADGE COMPONENT
// ============================================================

interface BadgeProps {
  label: string;
  variant?: Variant;
  size?: 'sm' | 'md';
  dot?: boolean;
  className?: string;
}

const variantStyles: Record<string, string> = {
  primary: 'bg-primary-100 text-primary-700',
  secondary: 'bg-secondary-100 text-secondary-700',
  success: 'bg-success-50 text-success-700',
  warning: 'bg-warning-50 text-warning-700',
  error: 'bg-error-50 text-error-700',
  info: 'bg-info-50 text-info-700',
  ghost: 'bg-surface-variant text-on-surface-variant',
  outline: 'border border-outline-variant text-on-surface-variant',
};

const dotColors: Record<string, string> = {
  primary: 'bg-primary-500',
  secondary: 'bg-secondary-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  error: 'bg-error-500',
  info: 'bg-info-500',
  ghost: 'bg-neutral-400',
  outline: 'bg-neutral-400',
};

export function Badge({
  label,
  variant = 'secondary',
  size = 'md',
  dot = false,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs',
        variantStyles[variant],
        className,
      )}
    >
      {dot && (
        <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', dotColors[variant])} />
      )}
      {label}
    </span>
  );
}

// ============================================================
// AVATAR COMPONENT
// ============================================================

interface AvatarProps {
  src?: string | null;
  name?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const avatarSizes = {
  xs: 'h-6 w-6 text-xs',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
};

function toInitials(name: string | null | undefined): string {
  if (!name) return '?';
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Avatar'}
        className={cn('rounded-full object-cover bg-neutral-100', avatarSizes[size], className)}
      />
    );
  }
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-700',
        avatarSizes[size],
        className,
      )}
      aria-label={name || undefined}
    >
      {toInitials(name)}
    </span>
  );
}

// ============================================================
// DIVIDER
// ============================================================

export function Divider({ label, className }: { label?: string; className?: string }) {
  if (!label) {
    return <hr className={cn('border-outline-variant', className)} />;
  }
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <hr className="flex-1 border-outline-variant" />
      <span className="text-xs text-on-surface-variant">{label}</span>
      <hr className="flex-1 border-outline-variant" />
    </div>
  );
}
