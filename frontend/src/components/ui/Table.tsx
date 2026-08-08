import { cn } from '@/lib/utils';
import type { TableColumn } from '@/types';
import { LoadingSpinner } from './LoadingSpinner';
import { EmptyState } from './EmptyState';

// ============================================================
// TABLE COMPONENT
// ============================================================

interface TableProps<T extends Record<string, unknown>> {
  columns: TableColumn<T>[];
  data: T[];
  loading?: boolean;
  emptyMessage?: string;
  rowKey?: keyof T | ((row: T) => string | number);
  onRowClick?: (row: T) => void;
  className?: string;
}

export function Table<T extends Record<string, unknown>>({
  columns,
  data,
  loading = false,
  emptyMessage = 'Không có dữ liệu',
  rowKey = 'id' as keyof T,
  onRowClick,
  className,
}: TableProps<T>) {
  function getRowKey(row: T, index: number): string | number {
    if (typeof rowKey === 'function') return rowKey(row);
    return (row[rowKey] as string | number) ?? index;
  }

  function getCellValue(row: T, col: TableColumn<T>): React.ReactNode {
    if (col.render) return col.render(col.accessor ? (typeof col.accessor === 'function' ? col.accessor(row) : row[col.accessor]) : undefined, row);
    if (!col.accessor) return null;
    if (typeof col.accessor === 'function') return String(col.accessor(row) ?? '—');
    const val = row[col.accessor as keyof T];
    return val != null ? String(val) : '—';
  }

  return (
    <div className={cn('w-full overflow-x-auto rounded-xl border border-outline-variant bg-surface', className)}>
      <table className="w-full min-w-full text-sm">
        {/* Head */}
        <thead className="bg-surface-variant border-b border-outline-variant">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{ width: col.width }}
                className={cn(
                  'px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap',
                  col.align === 'center' && 'text-center',
                  col.align === 'right' && 'text-right',
                  !col.align && 'text-left',
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>

        {/* Body */}
        <tbody className="divide-y divide-outline-variant">
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="py-16">
                <LoadingSpinner center />
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="py-16">
                <EmptyState message={emptyMessage} />
              </td>
            </tr>
          ) : (
            data.map((row, index) => (
              <tr
                key={getRowKey(row, index)}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  'transition-colors',
                  onRowClick && 'cursor-pointer hover:bg-surface-variant/50',
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'px-4 py-3 text-on-surface',
                      col.align === 'center' && 'text-center',
                      col.align === 'right' && 'text-right',
                    )}
                  >
                    {getCellValue(row, col)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
