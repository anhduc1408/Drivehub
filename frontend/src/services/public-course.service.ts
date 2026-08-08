// src/services/public-course.service.ts
import axios from 'axios';
import type { ApiResponse } from '@/types';
import type {
  PublicCoursePage,
  PublicCourseDetail,
  CatalogParams,
} from '@/types/course';

/**
 * UC-06: Public Course Catalog & Detail API service.
 *
 * IMPORTANT: Uses a SEPARATE axios instance (publicHttp) that:
 *   1. Has NO Authorization header interceptor — endpoints are permit-all (BR-1).
 *   2. Points to /api/public (not /api/v1 which requires auth).
 *   3. Handles 404 from Ex-1 without redirecting to /login.
 *
 * BR-2 (Uptime Preservation): The backend already enforces liveCourse IS NULL,
 *       so the frontend never needs to filter shadow drafts.
 * BR-3: All filter params (keyword, minCost, maxCost, page, size) forwarded as-is.
 * BR-5 (Caching): Done in backend (Redis). Frontend uses staleTime in TanStack Query.
 */

const publicHttp = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}/api/public`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30_000,
});

// ─── Service methods ───────────────────────────────────────────────────────────

export const publicCourseService = {
  /**
   * GET /api/public/courses
   * Returns a paginated list of PUBLISHED live courses.
   * BR-1 + BR-2 enforced on the backend.
   * BR-3: blank keyword sanitised server-side; pass it as-is.
   */
  async getCatalog(params?: CatalogParams): Promise<PublicCoursePage> {
    const cleanParams: Record<string, string | number> = {};

    if (params?.page)    cleanParams.page    = params.page;
    if (params?.size)    cleanParams.size    = params.size;
    if (params?.keyword?.trim()) cleanParams.keyword = params.keyword.trim();
    if (params?.category) cleanParams.category = params.category;
    if (params?.minCost !== undefined) cleanParams.minCost = params.minCost;
    if (params?.maxCost !== undefined) cleanParams.maxCost = params.maxCost;

    const res = await publicHttp.get<ApiResponse<PublicCoursePage>>('/courses', {
      params: cleanParams,
    });
    return res.data.result;
  },

  /**
   * GET /api/public/courses/:id
   * Returns full detail of a single PUBLISHED live course.
   * Ex-1: 404 if not PUBLISHED → let TanStack Query surface the error.
   * BR-4: ctaAction resolved on the backend based on SecurityContextHolder.
   */
  async getCourseDetail(courseId: number): Promise<PublicCourseDetail> {
    const res = await publicHttp.get<ApiResponse<PublicCourseDetail>>(
      `/courses/${courseId}`,
    );
    return res.data.result;
  },
};
