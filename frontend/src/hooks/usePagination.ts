import { useState, useCallback, useRef } from 'react';
import type { PaginationParams } from '@/types';
import { DEFAULT_PAGE_SIZE } from '@/constants';

// ============================================================
// PAGINATION HOOK
// ============================================================

interface UsePaginationOptions {
  initialPage?: number;
  initialSize?: number;
}

export function usePagination({ initialPage = 0, initialSize = DEFAULT_PAGE_SIZE }: UsePaginationOptions = {}) {
  const [page, setPage] = useState(initialPage);
  const [size, setSize] = useState(initialSize);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handleSizeChange = useCallback((newSize: number) => {
    setSize(newSize);
    setPage(0); // Reset to first page
  }, []);

  const reset = useCallback(() => {
    setPage(initialPage);
    setSize(initialSize);
  }, [initialPage, initialSize]);

  return {
    page,
    size,
    params: { page, size } satisfies PaginationParams,
    onPageChange: handlePageChange,
    onSizeChange: handleSizeChange,
    reset,
  };
}
