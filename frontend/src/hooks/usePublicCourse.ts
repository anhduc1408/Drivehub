// src/hooks/usePublicCourse.ts
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { publicCourseService } from '@/services/public-course.service';
import type { CatalogParams } from '@/types/course';

/**
 * UC-06: TanStack Query hooks for the public course catalog and detail pages.
 *
 * Cache strategy (BR-5):
 *   - Catalog: staleTime = 60s (backend Redis invalidates on Owner approval)
 *   - Detail:  staleTime = 120s (rarely changes once PUBLISHED)
 *   - gcTime defaults to 5 min (TanStack v5 default)
 */

// ─── Query key factory ─────────────────────────────────────────────────────────

export const publicCourseKeys = {
  all:     ['public-courses'] as const,
  catalog: (params: CatalogParams) => [...publicCourseKeys.all, 'catalog', params] as const,
  detail:  (id: number)            => [...publicCourseKeys.all, 'detail', id] as const,
};

// ─── usePublicCatalog ──────────────────────────────────────────────────────────

/**
 * Fetches the paginated public catalog (UC-06 Happy Path 6.1 - 6.3).
 * Alt-2: keepPreviousData while paginating — prevents flash of empty state.
 * Alt-3: isLoading / data?.data.length === 0 drives the empty state UI.
 *
 * @param params - CatalogParams (page, size, keyword, minCost, maxCost)
 */
export const usePublicCatalog = (params: CatalogParams = {}) => {
  const normalizedParams: CatalogParams = {
    page:    params.page    ?? 1,
    size:    params.size    ?? 12,
    keyword: params.keyword?.trim() || undefined,
    category: params.category || undefined,
    minCost: params.minCost,
    maxCost: params.maxCost,
  };

  return useQuery({
    queryKey: publicCourseKeys.catalog(normalizedParams),
    queryFn:  () => publicCourseService.getCatalog(normalizedParams),
    // BR-5: treat cached data as fresh for 60 seconds
    staleTime: 60_000,
    // Alt-2: keep showing previous page while the next one loads
    placeholderData: keepPreviousData,
  });
};

// ─── usePublicCourseDetail ─────────────────────────────────────────────────────

/**
 * Fetches full detail for a single PUBLISHED course (UC-06 Happy Path 6.4 - 6.6).
 * Ex-1: If backend returns 404 (COURSE_NOT_FOUND), isError = true.
 *       The page component renders a "Không tìm thấy khóa học" message.
 * BR-4: ctaAction from the response drives the CTA button label.
 *
 * @param courseId - ID of the course to fetch (must be > 0)
 */
export const usePublicCourseDetail = (courseId: number) => {
  return useQuery({
    queryKey: publicCourseKeys.detail(courseId),
    queryFn:  () => publicCourseService.getCourseDetail(courseId),
    enabled:  courseId > 0,
    // BR-5: treat detail as fresh for 2 minutes
    staleTime: 120_000,
    // Do NOT retry 404s — if the course is not published it won't become published automatically
    retry: (failureCount, error) => {
      if ((error as any)?.response?.status === 404) return false;
      return failureCount < 2;
    },
  });
};
