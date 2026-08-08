// c:\Code\DoAn\frontend\src\pages\learner\Feedback.tsx
import { useNavigate } from 'react-router-dom';
import { useGetLearnerFeedbacks } from '@/hooks/useFeedback';
import { Button, EmptyState } from '@/components/ui';
import { PageLoading } from '@/components/ui/LoadingSpinner';
import { Star, MessageSquare, Calendar, ArrowRight, User } from 'lucide-react';
import { ROUTES } from '@/constants';

const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  return new Intl.DateTimeFormat('vi-VN').format(new Date(dateString));
};

const getRatingText = (rating: number) => {
  switch (rating) {
    case 1: return 'Rất tệ';
    case 2: return 'Tệ';
    case 3: return 'Bình thường';
    case 4: return 'Tốt';
    case 5: return 'Rất tốt';
    default: return '';
  }
};

export default function LearnerFeedback() {
  const navigate = useNavigate();
  const { data: feedbacks = [], isLoading } = useGetLearnerFeedbacks();

  if (isLoading) return <PageLoading />;

  // Calculate statistics
  const totalFeedbacks = feedbacks.length;
  const avgRating = totalFeedbacks > 0
    ? (feedbacks.reduce((sum, f) => sum + f.rating, 0) / totalFeedbacks).toFixed(1)
    : '0';

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8">
      {/* Header */}
      <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-surface flex items-center gap-2">
            <MessageSquare className="text-primary" />
            Nhận xét của tôi
          </h1>
          <p className="text-on-surface-variant mt-2">
            Xem lại danh sách các nhận xét, đánh giá bạn đã đóng góp cho đội ngũ giảng viên.
          </p>
        </div>
        <Button
          variant="primary"
          className="flex items-center gap-2"
          onClick={() => navigate(ROUTES.LEARNER_HISTORY)}
        >
          Đánh giá ca học mới
          <ArrowRight size={16} />
        </Button>
      </header>

      {/* Summary Section */}
      {totalFeedbacks > 0 && (
        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-3xl p-6 md:p-8 text-white shadow-lg mb-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h2 className="text-xl md:text-2xl font-bold">Cảm ơn bạn đã đóng góp ý kiến!</h2>
            <p className="text-blue-100 text-sm max-w-md">
              Đóng góp của bạn giúp chúng tôi nâng cao chất lượng đào tạo và cải thiện trải nghiệm học tập của mọi học viên.
            </p>
          </div>
          <div className="flex gap-8 items-center bg-surface/10 backdrop-blur-md rounded-2xl px-6 py-4 border border-white/20">
            <div className="text-center">
              <span className="text-blue-200 text-xs block font-semibold uppercase tracking-wider">Đã đánh giá</span>
              <span className="text-3xl font-extrabold">{totalFeedbacks}</span>
            </div>
            <div className="w-px h-8 bg-surface/20"></div>
            <div className="text-center">
              <span className="text-blue-200 text-xs block font-semibold uppercase tracking-wider">Điểm trung bình</span>
              <span className="text-3xl font-extrabold flex items-center gap-1 justify-center">
                {avgRating}
                <Star size={20} className="fill-white text-white shrink-0 mb-1" />
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Feedbacks Grid */}
      {totalFeedbacks === 0 ? (
        <EmptyState
          message="Bạn chưa có nhận xét nào"
          description="Hãy tham gia các ca học thực tế, sau khi được giảng viên điểm danh bạn có thể đóng góp ý kiến đánh giá."
          action={{
            label: 'Xem lịch sử học tập',
            onClick: () => navigate(ROUTES.LEARNER_HISTORY)
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {feedbacks.map((feedback) => (
            <article
              key={feedback.feedbackId}
              className="bg-surface border border-default hover:border-strong transition-colors rounded-2xl p-6 shadow-md flex flex-col justify-between"
            >
              <div className="space-y-4">
                {/* Header card info */}
                <div className="flex justify-between items-start gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-background text-on-surface-variant rounded-xl">
                      <User size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-on-surface text-sm">
                        {feedback.instructorName || 'Giảng viên hệ thống'}
                      </h3>
                      <span className="text-xs text-disabled font-medium block">
                        Giảng viên thực hành
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex gap-0.5 text-amber-400">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={14}
                          className={star <= feedback.rating ? 'fill-amber-400' : 'text-slate-200'}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-bold text-primary">
                      {getRatingText(feedback.rating)}
                    </span>
                  </div>
                </div>

                {/* Comment content */}
                <div className="bg-background border border-slate-150 rounded-xl p-4 min-h-[80px]">
                  <p className="text-slate-700 text-sm italic font-medium leading-relaxed">
                    "{feedback.comment || 'Không có bình luận nhận xét.'}"
                  </p>
                </div>
              </div>

              {/* Card Footer */}
              <div className="flex items-center justify-between text-xs text-disabled pt-4 mt-4 border-t border-slate-100">
                <span className="flex items-center gap-1">
                  <Calendar size={12} />
                  {formatDate(feedback.createdAt)}
                </span>
                <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-semibold text-[10px]">
                  Mã ca học: #{feedback.bookingId}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
