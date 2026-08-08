import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

// ============================================================
// DATA TABLE — Reusable table with skeleton loading, empty state, pagination
// Used by CourseManagement, ClassManagement, and any paginated list
// ============================================================

interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  isLoading: boolean;
  page: number;
  totalPages: number;
  totalElements: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  rowKey: (row: T) => string | number;
  emptyIcon: ReactNode;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: ReactNode;
  entityLabel?: string;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  columns,
  data,
  isLoading,
  page,
  totalPages,
  totalElements,
  pageSize,
  onPageChange,
  rowKey,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyAction,
  entityLabel = 'mục',
  onRowClick,
}: DataTableProps<T>) {
  // Loading skeleton
  if (isLoading) {
    return (
      <div className="bg-surface rounded-xl border border-gray-200 overflow-hidden shadow-md">
        <div className="p-4 border-b border-gray-200 bg-background">
          <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse" />
        </div>
        <div className="divide-y divide-gray-200">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 flex items-center gap-4">
              <div className="w-16 h-12 bg-gray-200 rounded animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-1/3 animate-pulse" />
                <div className="h-3 bg-gray-200 rounded w-1/4 animate-pulse" />
              </div>
              <div className="h-4 bg-gray-200 rounded w-24 animate-pulse" />
              <div className="h-6 w-20 bg-gray-200 rounded-full animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Empty state
  if (!data || data.length === 0) {
    return (
      <div className="mt-6 flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-200 rounded-xl bg-surface min-h-[300px]">
        <div className="w-16 h-16 bg-background rounded-full flex items-center justify-center mb-4">
          {emptyIcon}
        </div>
        <h3 className="text-lg font-medium text-on-surface mb-1">{emptyTitle}</h3>
        <p className="text-sm text-on-surface-variant mb-6 text-center max-w-md">{emptyDescription}</p>
        {emptyAction}
      </div>
    );
  }

  // Data table
  return (
    <div className="bg-surface rounded-xl border border-gray-200 overflow-hidden shadow-md">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="bg-background border-b border-gray-200">
              {columns.map((col) => (
                <th key={col.key} className={`px-4 py-3 text-sm font-medium text-on-surface-variant ${col.className || ''}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-surface">
            {data.map((row) => (
              <tr
                key={rowKey(row)}
                className={`hover:bg-background transition-colors duration-150 group ${onRowClick ? 'cursor-pointer' : ''}`}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((col) => (
                  <td key={col.key} className={`px-4 py-3 ${col.className || ''}`}>
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between bg-surface">
        <span className="text-sm text-on-surface-variant">
          Hiển thị {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, totalElements)} trên tổng {totalElements} {entityLabel}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="w-8 h-8 flex items-center justify-center rounded border border-gray-300 text-on-surface-variant hover:bg-background disabled:opacity-50 disabled:hover:bg-surface"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="w-8 h-8 flex items-center justify-center rounded border border-gray-300 text-on-surface-variant hover:bg-background disabled:opacity-50 disabled:hover:bg-surface"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
