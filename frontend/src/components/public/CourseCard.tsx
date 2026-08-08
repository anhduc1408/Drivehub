// src/components/public/CourseCard.tsx
import { Link } from 'react-router-dom';
import { formatCurrency } from '@/lib/utils';
import type { PublicCourseCard } from '@/types/course';

interface CourseCardProps {
  course: PublicCourseCard;
}

const FALLBACK_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDMdUA83LMvbkcbMp4pjWsgQAy46UeHGKTmg6vKQ0m2lyt_5xAR7p-pMLyV9x1KoWJEt8dS4h3O-3LT-6wrp_xlObhSzgCWotzc7SnxkxZmJcfDFCLfJgWJM3SWHIHuhCHK2_0_BvqF9FF4CGFkbgiNIK0-CQJLO7MejYMf-Ps0njo8qOtj8hd_prCmADST8cxe2mYT939NrsSBgxZr_AH2Phl_FCwTWkg8GdNiVHrzdnPyqpV16AHrPAIkJp4Pe36RFsgXaKzlu98s';

export default function CourseCard({ course }: CourseCardProps) {
  return (
    <article className="group bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden hover:border-secondary hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)] transition-all duration-300 flex flex-col h-full relative">
      {/* Thumbnail */}
      <div className="h-48 bg-surface-variant relative overflow-hidden">
        <img
          src={course.image ?? FALLBACK_IMAGE}
          alt={course.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
          }}
        />
        {/* Duration badge */}
        <div className="absolute top-sm right-sm bg-surface/90 backdrop-blur-md text-on-surface px-md py-xs rounded-full border border-outline-variant flex items-center gap-xs shadow-md">
          <span className="material-symbols-outlined text-[14px]">schedule</span>
          <span className="text-label-sm font-label-sm">{course.duration}</span>
        </div>
      </div>

      {/* Card body */}
      <div className="p-md flex flex-col flex-grow">
        {/* Fee badge */}
        <div className="flex items-center gap-xs mb-sm">
          {course.feeBatchCount > 0 ? (
            <span className="px-2 py-0.5 bg-surface-container text-on-surface-variant rounded text-[10px] font-bold uppercase tracking-wider">
              {course.feeBatchCount} đợt thanh toán
            </span>
          ) : (
            <span className="px-2 py-0.5 bg-surface-container text-on-surface-variant rounded text-[10px] font-bold uppercase tracking-wider">
              Thanh toán 1 lần
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-title-lg font-title-lg text-on-surface mb-xs leading-tight line-clamp-2">
          {course.name}
        </h3>

        {/* Description */}
        <p className="text-body-md font-body-md text-on-surface-variant mb-md flex-grow line-clamp-2">
          {course.description}
        </p>

        {/* Footer: price + CTA */}
        <div className="pt-sm border-t border-outline-variant flex justify-between items-end mt-auto">
          <div>
            <p className="text-label-sm font-label-sm text-on-surface-variant mb-xs">Trọn gói từ</p>
            <p className="text-title-lg font-title-lg text-primary font-bold">
              {formatCurrency(course.totalCost)}
            </p>
          </div>
          <Link
            to={`/courses/${course.courseId}`}
            className="h-10 px-md bg-surface border border-outline text-on-surface rounded-xl text-label-md font-label-md hover:bg-surface-variant hover:border-secondary transition-colors flex items-center justify-center whitespace-nowrap"
          >
            Xem chi tiết
          </Link>
        </div>
      </div>
    </article>
  );
}

// ─── Skeleton loader (Alt-3 loading state) ────────────────────────────────────
export function CourseCardSkeleton() {
  return (
    <div className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden flex flex-col h-full animate-pulse">
      <div className="h-48 bg-surface-variant" />
      <div className="p-md flex flex-col gap-sm flex-grow">
        <div className="h-4 bg-surface-variant rounded w-1/3" />
        <div className="h-5 bg-surface-variant rounded w-3/4" />
        <div className="h-4 bg-surface-variant rounded w-full" />
        <div className="h-4 bg-surface-variant rounded w-2/3" />
        <div className="mt-auto pt-sm border-t border-outline-variant flex justify-between items-center">
          <div className="h-6 bg-surface-variant rounded w-24" />
          <div className="h-10 bg-surface-variant rounded w-24" />
        </div>
      </div>
    </div>
  );
}
