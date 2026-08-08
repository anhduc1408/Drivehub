import { cn } from '@/lib/utils';

// ============================================================
// STATUS BADGE — Reusable status indicator component
// Used by CourseManagement, ClassManagement, and any list view
// ============================================================

interface StatusBadgeProps {
  status: string;
  colorMap: Record<string, string>;
  labelMap: Record<string, string>;
  className?: string;
}

export function StatusBadge({ status, colorMap, labelMap, className }: StatusBadgeProps) {
  const color = colorMap[status] || 'bg-background text-on-surface';
  const label = labelMap[status] || status;

  return (
    <span className={cn('px-2 inline-flex items-center w-max whitespace-nowrap text-xs leading-5 font-semibold rounded-full', color, className)}>
      {label}
    </span>
  );
}
