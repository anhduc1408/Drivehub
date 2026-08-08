import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// ============================================================
// PAGINATION COMPONENT
// ============================================================

interface PaginationProps {
  page: number;           // 0-indexed (Spring Boot default)
  totalPages: number;
  totalElements: number;
  size: number;
  onPageChange: (page: number) => void;
  onSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

const DEFAULT_SIZE_OPTIONS = [10, 20, 50, 100];

export function Pagination({
  page,
  totalPages,
  totalElements,
  size,
  onPageChange,
  onSizeChange,
  pageSizeOptions = DEFAULT_SIZE_OPTIONS,
  className,
}: PaginationProps) {
  const from = totalElements === 0 ? 0 : page * size + 1;
  const to = Math.min((page + 1) * size, totalElements);

  function getPageNumbers(): (number | 'ellipsis')[] {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i);
    const pages: (number | 'ellipsis')[] = [];
    if (page <= 3) {
      pages.push(0, 1, 2, 3, 4, 'ellipsis', totalPages - 1);
    } else if (page >= totalPages - 4) {
      pages.push(0, 'ellipsis', totalPages - 5, totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1);
    } else {
      pages.push(0, 'ellipsis', page - 1, page, page + 1, 'ellipsis', totalPages - 1);
    }
    return pages;
  }

  return (
    <div className={cn('flex flex-col sm:flex-row items-center justify-between gap-4', className)}>
      {/* Info */}
      <div className="flex items-center gap-3 text-sm text-on-surface-variant">

        {onSizeChange && (
          <div className="flex items-center gap-1.5">
            <span>Hiện</span>
            <select
              value={size}
              onChange={(e) => onSizeChange(Number(e.target.value))}
              className="rounded border border-outline-variant bg-surface px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {pageSizeOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <span>/ trang</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1">
        <PageButton
          onClick={() => onPageChange(0)}
          disabled={page === 0}
          aria-label="Trang đầu"
        >
          <ChevronsLeft size={16} />
        </PageButton>
        <PageButton
          onClick={() => onPageChange(page - 1)}
          disabled={page === 0}
          aria-label="Trang trước"
        >
          <ChevronLeft size={16} />
        </PageButton>

        {getPageNumbers().map((p, i) =>
          p === 'ellipsis' ? (
            <span key={`ellipsis-${i}`} className="px-2 text-on-surface-variant">…</span>
          ) : (
            <PageButton
              key={p}
              onClick={() => onPageChange(p)}
              active={p === page}
            >
              {p + 1}
            </PageButton>
          ),
        )}

        <PageButton
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages - 1}
          aria-label="Trang sau"
        >
          <ChevronRight size={16} />
        </PageButton>
        <PageButton
          onClick={() => onPageChange(totalPages - 1)}
          disabled={page >= totalPages - 1}
          aria-label="Trang cuối"
        >
          <ChevronsRight size={16} />
        </PageButton>
      </div>
    </div>
  );
}

// ---- Internal PageButton ----
function PageButton({
  children,
  onClick,
  disabled = false,
  active = false,
  'aria-label': ariaLabel,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  'aria-label'?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        active
          ? 'bg-primary text-white font-medium hover:bg-primary-700'
          : 'text-on-surface-variant hover:bg-surface-variant',
        disabled && 'opacity-50 cursor-not-allowed hover:bg-transparent hover:text-on-surface-variant'
      )}
    >
      {children}
    </button>
  );
}
