// src/pages/public/CourseList.tsx
import { useState, useCallback, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { usePublicCatalog } from '@/hooks/usePublicCourse';
import { formatCurrency } from '@/lib/utils';
import type { CatalogParams, PublicCourseCard } from '@/types/course';
import { Search, GraduationCap, Clock, ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';

// ─── Fallback image ────────────────────────────────────────────────────────────

const FALLBACK_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDMdUA83LMvbkcbMp4pjWsgQAy46UeHGKTmg6vKQ0m2lyt_5xAR7p-pMLyV9x1KoWJEt8dS4h3O-3LT-6wrp_xlObhSzgCWotzc7SnxkxZmJcfDFCLfJgWJM3SWHIHuhCHK2_0_BvqF9FF4CGFkbgiNIK0-CQJLO7MejYMf-Ps0njo8qOtj8hd_prCmADST8cxe2mYT939NrsSBgxZr_AH2Phl_FCwTWkg8GdNiVHrzdnPyqpV16AHrPAIkJp4Pe36RFsgXaKzlu98s';

// ─── Course card skeleton ──────────────────────────────────────────────────────

function CardSkeleton() {
  return (
    <div className="bg-surface rounded-xl border border-gray-200 shadow-md overflow-hidden animate-pulse flex flex-col">
      <div className="h-44 bg-gray-200" />
      <div className="p-4 flex flex-col gap-3 flex-grow">
        <div className="h-3 bg-gray-200 rounded w-1/4" />
        <div className="h-5 bg-gray-200 rounded w-3/4" />
        <div className="h-3 bg-gray-200 rounded w-full" />
        <div className="h-3 bg-gray-200 rounded w-5/6" />
        <div className="mt-auto pt-3 flex justify-between items-center">
          <div className="h-5 bg-gray-200 rounded w-28" />
          <div className="h-8 bg-gray-200 rounded w-24" />
        </div>
      </div>
    </div>
  );
}

// ─── Course card ───────────────────────────────────────────────────────────────

function CourseCard({ course }: { course: PublicCourseCard }) {
  return (
    <article className="bg-surface rounded-xl border border-gray-200 shadow-md overflow-hidden hover:shadow-md transition-shadow duration-200 flex flex-col h-full">
      {/* Image */}
      <div className="relative h-44 bg-background overflow-hidden shrink-0">
        {course.image ? (
          <img
            src={course.image}
            alt={course.name}
            className="w-full h-full object-cover"
            onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMG; }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            <ImageIcon size={40} />
          </div>
        )}
        {/* Duration badge */}
        <div className="absolute top-2 right-2 bg-surface/90 backdrop-blur-sm text-gray-700 px-2 py-0.5 rounded text-xs font-medium flex items-center gap-1 shadow-md border border-gray-200">
          <Clock size={11} />
          {course.duration}
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col flex-grow">
        {/* Fee badge */}
        <div className="mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-blue-50 text-blue-700 border border-blue-100">
            {course.feeBatchCount > 0 ? `${course.feeBatchCount} đợt thanh toán` : 'Thanh toán 1 lần'}
          </span>
        </div>

        {/* Name */}
        <h3 className="text-base font-semibold text-on-surface mb-1 leading-snug line-clamp-2">
          {course.name}
        </h3>

        {/* Description */}
        <p className="text-sm text-on-surface-variant mb-4 flex-grow line-clamp-2">
          {course.description}
        </p>

        {/* Price + CTA */}
        <div className="flex items-center justify-between gap-3 pt-3 border-t border-gray-100 mt-auto">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-primary-600 uppercase tracking-wider mb-0.5">Chi phí</p>
            <p className="text-lg font-extrabold text-primary-950 truncate">
              {formatCurrency(course.totalCost)}
            </p>
          </div>
          <Link
            to={`/courses/${course.courseId}`}
            className="shrink-0 px-3 py-1.5 border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-background transition-colors"
          >
            Xem chi tiết
          </Link>
        </div>
      </div>
    </article>
  );
}

// ─── Pagination ────────────────────────────────────────────────────────────────

function Pagination({
  currentPage, totalPages, totalElements, pageSize, onPageChange, isLoading,
}: {
  currentPage: number; totalPages: number; totalElements: number;
  pageSize: number; onPageChange: (p: number) => void; isLoading: boolean;
}) {
  if (totalPages <= 1) return null;
  const from = (currentPage - 1) * pageSize + 1;
  const to   = Math.min(currentPage * pageSize, totalElements);

  const pages: number[] = [];
  const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  for (let i = start; i <= Math.min(start + 4, totalPages); i++) pages.push(i);

  return (
    <div className="flex items-center justify-between px-1 pt-4">
      <p className="text-sm text-on-surface-variant hidden md:block">
        {from}–{to} / {totalElements} khóa học
      </p>
      <div className="flex items-center gap-1 mx-auto md:mx-0">
        <button
          id="pagination-prev"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1 || isLoading}
          className="p-1.5 rounded border border-gray-200 text-on-surface-variant hover:bg-background disabled:opacity-40"
        >
          <ChevronLeft size={16} />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            id={`pagination-page-${p}`}
            onClick={() => onPageChange(p)}
            disabled={isLoading}
            className={`min-w-[32px] h-8 px-2 rounded border text-sm font-medium transition-colors ${
              p === currentPage
                ? 'bg-primary border-blue-600 text-white'
                : 'border-gray-200 text-gray-700 hover:bg-background'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          id="pagination-next"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages || isLoading}
          className="p-1.5 rounded border border-gray-200 text-on-surface-variant hover:bg-background disabled:opacity-40"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 6;

export default function CourseList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentPage = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
  const keyword     = searchParams.get('keyword') ?? '';
  const category    = searchParams.get('category') ?? '';
  const [inputKeyword, setInputKeyword] = useState(keyword);

  const params: CatalogParams = {
    page: currentPage, size: PAGE_SIZE,
    keyword: keyword || undefined,
    category: category || undefined,
  };

  const { data, isLoading, isPlaceholderData, isError } = usePublicCatalog(params);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(updates).forEach(([k, v]) => {
        if (v === null || v === '') next.delete(k); else next.set(k, v);
      });
      next.delete('page');
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      const currentKeyword = searchParams.get('keyword') ?? '';
      if (inputKeyword.trim() !== currentKeyword) {
        updateParams({ keyword: inputKeyword.trim() || null });
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [inputKeyword, updateParams, searchParams]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const handlePageChange = (page: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(page));
    setSearchParams(next, { replace: true });
  };

  const courses        = data?.data ?? [];
  const totalPages     = data?.totalPages ?? 0;
  const totalElements  = data?.totalElements ?? 0;

  return (
    <>
      <title>Danh sách khóa học - DriveHub</title>
      <meta name="description" content="Khám phá các lộ trình đào tạo lái xe chuyên nghiệp tại DriveHub." />

      <main className="w-full max-w-7xl mx-auto p-4 md:p-6 flex-grow">
        {/* Heading */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-on-surface">Danh sách khóa học</h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Khám phá các lộ trình đào tạo lái xe chuyên nghiệp tại Trần Long DriveHub.
          </p>
        </div>

        {/* Filters bar — same style as manager page */}
        <div className="flex flex-col md:flex-row gap-3 bg-surface p-4 rounded-xl border border-gray-200 shadow-md mb-6">
          <form onSubmit={handleSearch} className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-disabled" size={16} />
            <input
              id="catalog-search-input"
              value={inputKeyword}
              onChange={(e) => setInputKeyword(e.target.value)}
              className="w-full h-9 pl-9 pr-4 bg-surface border border-gray-200 rounded-lg text-on-surface text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none placeholder:text-disabled transition-all"
              placeholder="Tìm kiếm khóa học (vd: B2 nâng cao)..."
              type="text"
              maxLength={100}
            />
          </form>

          <select
            id="catalog-category-filter"
            value={category}
            onChange={(e) => updateParams({ category: e.target.value || null })}
            className="h-9 px-3 bg-surface border border-gray-200 rounded-lg text-gray-700 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
          >
            <option value="">Tất cả hạng xe</option>
            <option value="A1">Hạng A1</option>
            <option value="A">Hạng A</option>
            <option value="B">Hạng B</option>
          </select>

          {(keyword || category) && (
            <button
              id="catalog-clear-filters"
              onClick={() => { setInputKeyword(''); setSearchParams(new URLSearchParams(), { replace: true }); }}
              className="h-9 px-3 text-sm text-on-surface-variant border border-gray-200 rounded-lg hover:bg-background whitespace-nowrap"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: PAGE_SIZE }).map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center bg-surface rounded-xl border border-gray-200 shadow-md">
            <GraduationCap className="text-gray-300" size={52} />
            <p className="text-base font-semibold text-gray-700">Không thể tải danh sách khóa học</p>
            <p className="text-sm text-on-surface-variant">Vui lòng kiểm tra kết nối mạng và thử lại.</p>
          </div>
        ) : courses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center bg-surface rounded-xl border border-gray-200 shadow-md">
            <GraduationCap className="text-gray-300" size={52} />
            <p className="text-base font-semibold text-gray-700">Không tìm thấy khóa học nào</p>
            <p className="text-sm text-on-surface-variant">Thử thay đổi từ khóa hoặc điều chỉnh bộ lọc.</p>
          </div>
        ) : (
          <div className={`transition-opacity ${isPlaceholderData ? 'opacity-60 pointer-events-none' : ''}`}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {courses.map((course) => <CourseCard key={course.courseId} course={course} />)}
            </div>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={PAGE_SIZE}
              onPageChange={handlePageChange}
              isLoading={isLoading || isPlaceholderData}
            />
          </div>
        )}
      </main>
    </>
  );
}
