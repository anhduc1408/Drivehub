// src/pages/public/CourseDetail.tsx
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useMemo } from 'react';
import { usePublicCourseDetail } from '@/hooks/usePublicCourse';
import { useCourseEligibility } from '@/hooks/useCourse';
import { useAuthStore } from '@/store';
import { ROUTES } from '@/constants';
import { formatCurrency } from '@/lib/utils';
import type { PublicCourseDetail } from '@/types/course';
import {
  Clock, BookOpen, Car, MapPin, ChevronRight, ArrowLeft,
  AlertCircle, Star, Users, ShieldCheck, CheckCircle2, ThumbsUp
} from 'lucide-react';

// ─── Role-based CTA (BR-4) ──────────────────────────────────────────────────────────

type CtaConfig =
  | { kind: 'link'; label: string; to: string }
  | { kind: 'disabled'; label: string };

function resolveCta(isAuthenticated: boolean, role: string | null, courseId: number, eligibilityStatus?: string): CtaConfig {
  if (!isAuthenticated || !role || role === 'USER' || role === 'GUEST') {
    return { kind: 'link', label: 'Đăng ký ngay →', to: `/checkout/${courseId}` };
  }
  
  if (role === 'LEARNER') {
    if (eligibilityStatus === 'STUDYING') {
      return { kind: 'link', label: 'Xem lịch học →', to: ROUTES.LEARNER_HISTORY };
    }
    if (eligibilityStatus === 'CATEGORY_BLOCKED') {
      return { kind: 'disabled', label: 'Bạn đã đăng ký hạng bằng này' };
    }
    return { kind: 'link', label: 'Đăng ký ngay →', to: `/checkout/${courseId}` };
  }

  switch (role) {
    case 'MANAGER':  return { kind: 'link', label: 'Chỉnh sửa khóa học →', to: ROUTES.MANAGER_COURSES };
    case 'OWNER':
    case 'INSTRUCTOR':
    case 'SALE':     return { kind: 'disabled', label: 'Tính năng không khả dụng' };
    default:         return { kind: 'link', label: 'Đăng ký ngay →', to: `/checkout/${courseId}` };
  }
}

// ─── Skeleton ──────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
      <div className="lg:col-span-8 space-y-5">
        <div className="h-72 bg-gray-200 rounded-xl" />
        <div className="bg-surface border border-gray-200 rounded-xl p-5 space-y-3">
          <div className="h-5 bg-gray-200 rounded w-1/3" />
          <div className="h-4 bg-gray-200 rounded w-full" />
          <div className="h-4 bg-gray-200 rounded w-5/6" />
          <div className="h-4 bg-gray-200 rounded w-4/6" />
        </div>
        <div className="bg-surface border border-gray-200 rounded-xl p-5 space-y-3">
          <div className="h-5 bg-gray-200 rounded w-1/3" />
          <div className="h-24 bg-gray-200 rounded" />
        </div>
      </div>
      <div className="lg:col-span-4">
        <div className="bg-surface border border-gray-200 rounded-xl p-5 space-y-4">
          <div className="h-8 bg-gray-200 rounded w-3/4 mx-auto" />
          <div className="h-4 bg-gray-200 rounded" />
          <div className="h-4 bg-gray-200 rounded w-5/6" />
          <div className="h-10 bg-gray-200 rounded mt-4" />
        </div>
      </div>
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const courseId = parseInt(id ?? '0', 10);

  const { isAuthenticated, currentActiveRole, roles } = useAuthStore();
  const activeRole = currentActiveRole ?? roles?.[0] ?? null;
  
  const { data: eligibility, isLoading: isEligibilityLoading } = useCourseEligibility(courseId, activeRole === 'LEARNER');
  
  const cta = useMemo(() => {
    if (activeRole === 'LEARNER' && isEligibilityLoading) {
      return { kind: 'disabled', label: 'Đang kiểm tra...' } as CtaConfig;
    }
    return resolveCta(isAuthenticated, activeRole, courseId, eligibility?.status);
  }, [isAuthenticated, activeRole, courseId, eligibility?.status, isEligibilityLoading]);

  const { data: course, isLoading, isError, error } = usePublicCourseDetail(courseId);
  const is404 = isError && (error as any)?.response?.status === 404;

  if (!courseId || isNaN(courseId)) {
    return (
      <main className="w-full max-w-7xl mx-auto p-6 flex flex-col items-center justify-center py-20 gap-4 text-center">
        <AlertCircle className="text-gray-300" size={52} />
        <p className="text-lg font-semibold text-gray-700">ID khóa học không hợp lệ</p>
        <Link to="/courses" className="text-primary hover:underline text-sm">← Quay lại danh sách</Link>
      </main>
    );
  }

  return (
    <>
      {course && (
        <>
          <title>{`${course.name} - DriveHub`}</title>
          <meta name="description" content={course.description} />
        </>
      )}

      <main className="w-full max-w-7xl mx-auto p-4 md:p-6 flex-grow">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1 text-sm text-on-surface-variant mb-5" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
          <ChevronRight size={14} />
          <Link to="/courses" className="hover:text-primary transition-colors">Khóa học</Link>
          {course && (
            <>
              <ChevronRight size={14} />
              <span className="text-on-surface font-medium line-clamp-1">{course.name}</span>
            </>
          )}
        </nav>

        {/* Loading */}
        {isLoading && <Skeleton />}

        {/* 404 */}
        {is404 && (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center bg-surface rounded-xl border border-gray-200 shadow-md">
            <BookOpen className="text-gray-300" size={52} />
            <p className="text-lg font-semibold text-gray-700">Không tìm thấy khóa học</p>
            <p className="text-sm text-on-surface-variant max-w-xs">
              Khóa học này không còn khả dụng hoặc chưa được công bố.
            </p>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              <ArrowLeft size={15} /> Xem tất cả khóa học
            </Link>
          </div>
        )}

        {/* General error */}
        {isError && !is404 && (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center bg-surface rounded-xl border border-gray-200 shadow-md">
            <AlertCircle className="text-gray-300" size={52} />
            <p className="text-base font-semibold text-gray-700">Không thể tải thông tin khóa học</p>
            <button onClick={() => navigate(0)} className="text-primary hover:underline text-sm">Thử lại</button>
          </div>
        )}

        {/* Detail content */}
        {course && !isLoading && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* ── Left column ── */}
            <div className="lg:col-span-8 flex flex-col gap-5">

              {/* Hero image */}
              <div className="relative bg-gray-900 rounded-xl overflow-hidden h-64 md:h-80 shadow-md">
                {course.image ? (
                  <img src={course.image} alt={course.name} className="w-full h-full object-cover opacity-90" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                    <BookOpen size={64} />
                  </div>
                )}
                {/* Gradient overlay + title */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 p-5 w-full">
                  {/* Badges */}
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-primary text-white">
                      Hạng {course.category}
                    </span>
                    <span className="flex items-center gap-1 text-white/80 text-xs">
                      <Clock size={12} /> {course.duration}
                    </span>
                    {course.feeBatches.length > 0 && (
                      <span className="flex items-center gap-1 text-white/80 text-xs">
                        <Star size={12} /> {course.feeBatches.length} đợt thanh toán
                      </span>
                    )}
                  </div>
                  <h1 className="text-xl md:text-2xl font-bold text-white leading-tight">
                    {course.name}
                  </h1>
                </div>
              </div>

              {/* Chi tiết khóa học */}
              <section className="bg-surface border border-gray-200 shadow-md rounded-xl p-5">
                <h2 className="text-base font-semibold text-on-surface mb-3 pb-2 border-b border-gray-100">
                  Chi tiết khóa học
                </h2>
                <div
                  className="text-sm text-on-surface-variant leading-relaxed space-y-2 prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: course.description }}
                />
                {course.content && (
                  <div
                    className="text-sm text-on-surface-variant leading-relaxed space-y-2 mt-3 prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: course.content }}
                  />
                )}
              </section>

              {/* Lịch trình thanh toán */}
              {course.feeBatches.length > 1 && (
                <section className="bg-surface border border-gray-200 shadow-md rounded-xl p-5">
                  <h2 className="text-base font-semibold text-on-surface mb-3 pb-2 border-b border-gray-100">
                    Lịch trình thanh toán
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-background border-b border-gray-200">
                          <th className="px-4 py-2.5 font-medium text-on-surface-variant">Giai đoạn</th>
                          <th className="px-4 py-2.5 font-medium text-on-surface-variant">Thời điểm</th>
                          <th className="px-4 py-2.5 font-medium text-on-surface-variant text-right">Số tiền (VNĐ)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {course.feeBatches.map((batch, idx) => (
                          <tr key={idx} className="text-gray-700">
                            <td className="px-4 py-2.5">Đợt {idx + 1}</td>
                            <td className="px-4 py-2.5">
                              {batch.duration === 0
                                ? 'Khi nộp hồ sơ đăng ký'
                                : `Sau ${batch.duration} ngày`}
                            </td>
                            <td className="px-4 py-2.5 text-right font-medium">
                              {formatCurrency(batch.cost)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t-2 border-gray-200 bg-background">
                        <tr className="font-semibold text-on-surface">
                          <td colSpan={2} className="px-4 py-2.5 text-right">Tổng cộng</td>
                          <td className="px-4 py-2.5 text-right text-blue-700">
                            {formatCurrency(course.totalCost)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </section>
              )}

              {/* Lưu ý quan trọng */}
              {course.note && (
                <section className="bg-surface border border-gray-200 shadow-md rounded-xl p-5">
                  <h3 className="text-base font-semibold text-on-surface mb-3 pb-2 border-b border-gray-100 flex items-center gap-2">
                    <AlertCircle size={16} className="text-yellow-500" />
                    Lưu ý quan trọng
                  </h3>
                  <div
                    className="text-sm text-on-surface-variant leading-relaxed prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: course.note }}
                  />
                </section>
              )}
            </div>

            {/* ── Right column: Sticky summary ── */}
            <div className="lg:col-span-4">
              <div className="sticky top-24 bg-surface border border-gray-200 shadow-md rounded-xl p-5 flex flex-col gap-4">

                {/* Total cost */}
                <div className="text-center pb-3 border-b border-gray-100">
                  <p className="text-xs font-semibold text-disabled uppercase tracking-wider mb-1">
                    Tổng chi phí
                  </p>
                  <p className="text-3xl font-bold text-blue-700">
                    {formatCurrency(course.totalCost)}
                  </p>
                  {course.feeBatches.length > 0 && (
                    <p className="text-xs text-on-surface-variant mt-1">
                      Trả góp: {course.feeBatches.length} đợt thanh toán
                    </p>
                  )}
                </div>

                {/* Quick info */}
                <div className="flex flex-col gap-3 text-sm mb-6 bg-background/50 p-4 rounded-xl border border-gray-100">
                  <div className="flex items-start gap-3">
                    <Clock size={16} className="text-primary mt-0.5 shrink-0" />
                    <div>
                      <span className="block font-medium text-on-surface">Lịch học linh hoạt</span>
                      <span className="block text-xs text-on-surface-variant mt-0.5">Tự do sắp xếp lịch học, hỗ trợ học ngoài giờ</span>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <ShieldCheck size={16} className="text-primary mt-0.5 shrink-0" />
                    <div>
                      <span className="block font-medium text-on-surface">Hỗ trợ từ A-Z</span>
                      <span className="block text-xs text-on-surface-variant mt-0.5">Tư vấn, làm hồ sơ, thủ tục thi nhanh chóng</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <CheckCircle2 size={16} className="text-primary mt-0.5 shrink-0" />
                    <div>
                      <span className="block font-medium text-on-surface">Đào tạo bài bản</span>
                      <span className="block text-xs text-on-surface-variant mt-0.5">Cam kết chất lượng dạy học theo chuẩn của Bộ GTVT</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <ThumbsUp size={16} className="text-primary mt-0.5 shrink-0" />
                    <div>
                      <span className="block font-medium text-on-surface">Tỷ lệ đỗ &gt; 95%</span>
                      <span className="block text-xs text-on-surface-variant mt-0.5">Học viên được hướng dẫn tận tình, bám sát đề thi</span>
                    </div>
                  </div>
                </div>

                {/* CTA button (role-based) */}
                {cta.kind === 'disabled' ? (
                  <button
                    disabled
                    className="w-full py-3 bg-background text-disabled rounded-lg text-sm font-medium cursor-not-allowed"
                    title="Chức năng không khả dụng với vai trò của bạn"
                  >
                    {cta.label}
                  </button>
                ) : (
                  <Link
                    id="course-detail-cta"
                    to={cta.to}
                    className="w-full py-3 bg-primary-950 hover:bg-primary-900 text-white rounded-lg text-sm font-semibold text-center transition-colors flex items-center justify-center"
                  >
                    {cta.label}
                  </Link>
                )}

                {!isAuthenticated && (
                  <p className="text-center text-xs text-disabled -mt-2">
                    Giữ chỗ không cần thanh toán ngay
                  </p>
                )}

                {/* Learner count (static placeholder) */}
                <div className="flex items-center justify-center gap-1.5 text-xs text-on-surface-variant pt-1 border-t border-gray-100">
                  <Users size={13} />
                  Hơn 500+ học viên đã đăng ký
                </div>
              </div>
            </div>

          </div>
        )}
      </main>
    </>
  );
}
