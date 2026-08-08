// c:\Code\DoAn\frontend\src\pages\learner\LearningHistory.tsx
import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useGetLearnerBookingHistory, useCreateFeedback, useGetFeedbackByBookingId } from '@/hooks/useFeedback';
import { Modal, Button, Badge } from '@/components/ui';
import { PageLoading } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Star, Calendar, Clock, User, Award, History, MessageSquare, AlertCircle } from 'lucide-react';

const feedbackSchema = z.object({
  bookingId: z.number(),
  rating: z.number().min(1, 'Vui lòng chọn mức độ đánh giá').max(5),
  comment: z.string().max(255, 'Nhận xét không được vượt quá 255 ký tự').optional().or(z.literal('')),
});

type FeedbackFormValues = z.infer<typeof feedbackSchema>;

const getSlotTime = (slot: number) => {
  const times: { [key: number]: string } = {
    1: '07:00 - 08:00',
    2: '08:00 - 09:00',
    3: '09:00 - 10:00',
    4: '10:00 - 11:00',
    5: '11:00 - 12:00',
    6: '13:00 - 14:00',
    7: '14:00 - 15:00',
    8: '15:00 - 16:00',
    9: '16:00 - 17:00',
    10: '17:00 - 18:00',
    11: '18:00 - 19:00',
  };
  return times[slot] ? `Ca ${slot} (${times[slot]})` : `Ca ${slot}`;
};

const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  return new Intl.DateTimeFormat('vi-VN').format(new Date(dateString));
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'BOOKED':
      return <Badge variant="info" label="Đã đặt lịch" />;
    case 'CANCELLED':
      return <Badge variant="error" label="Đã hủy" />;
    case 'COMPLETED':
      return <Badge variant="success" label="Đã kết thúc" />;
    case 'NO_SHOW':
      return <Badge variant="error" label="Học viên vắng" />;
    case 'PENDING_CANCEL':
      return <Badge variant="warning" label="Chờ hủy" />;
    default:
      return <Badge variant="outline" label={status} />;
  }
};

const getAttendanceBadge = (attendance: string) => {
  switch (attendance) {
    case 'PRESENT':
      return <Badge variant="success" label="Đã học" />;
    case 'ABSENT':
      return <Badge variant="error" label="Vắng mặt" />;
    case 'PENDING':
      return <Badge variant="outline" label="Chờ điểm danh" />;
    default:
      return <Badge variant="outline" label={attendance} />;
  }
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

export default function LearningHistory() {
  const { data: bookings = [], isLoading, refetch } = useGetLearnerBookingHistory();
  const createFeedback = useCreateFeedback();

  // State for Feedback modals
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null);
  const [viewBookingId, setViewBookingId] = useState<number | null>(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  // Fetch feedback detail for view modal
  const { data: feedbackDetail, isLoading: isLoadingFeedback } = useGetFeedbackByBookingId(
    viewBookingId || 0,
    isViewModalOpen && !!viewBookingId
  );

  // Filter states
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // React Hook Form for submitting feedback
  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors }
  } = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      bookingId: 0,
      rating: 5,
      comment: '',
    }
  });

  const handleOpenSubmitModal = (bookingId: number) => {
    setSelectedBookingId(bookingId);
    setValue('bookingId', bookingId);
    setValue('rating', 5);
    setValue('comment', '');
    setIsSubmitModalOpen(true);
  };

  const handleCloseSubmitModal = () => {
    setIsSubmitModalOpen(false);
    setSelectedBookingId(null);
    reset();
  };

  const handleOpenViewModal = (bookingId: number) => {
    setViewBookingId(bookingId);
    setIsViewModalOpen(true);
  };

  const handleCloseViewModal = () => {
    setIsViewModalOpen(false);
    setViewBookingId(null);
  };

  const onSubmitFeedback = (data: FeedbackFormValues) => {
    createFeedback.mutate(data, {
      onSuccess: () => {
        handleCloseSubmitModal();
        refetch();
      }
    });
  };

  // Filter bookings list
  const filteredBookings = bookings.filter((booking) => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'COMPLETED_ATTENDED') {
      return booking.status === 'COMPLETED' && booking.attendance === 'PRESENT';
    }
    if (statusFilter === 'FEEDBACKED') {
      return booking.hasFeedback;
    }
    if (statusFilter === 'NEEDS_FEEDBACK') {
      return booking.status === 'COMPLETED' && booking.attendance === 'PRESENT' && !booking.hasFeedback;
    }
    return booking.status === statusFilter;
  });

  // Calculate statistics
  const totalBookings = bookings.length;
  const completedAttended = bookings.filter(b => b.status === 'COMPLETED' && b.attendance === 'PRESENT').length;
  const pendingAttendance = bookings.filter(b => b.status === 'BOOKED' || b.status === 'PENDING_CANCEL').length;
  const feedbackedCount = bookings.filter(b => b.hasFeedback).length;

  if (isLoading) return <PageLoading />;

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8">
      {/* Header */}
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-on-surface flex items-center gap-2">
          <History className="text-primary" />
          Lịch sử học tập
        </h1>
        <p className="text-on-surface-variant mt-2">
          Theo dõi hành trình tập lái xe của bạn, xem thông tin điểm danh và gửi đánh giá chất lượng buổi dạy của giảng viên.
        </p>
      </header>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-surface border border-default rounded-2xl p-6 shadow-md flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-primary rounded-xl">
            <Calendar size={24} />
          </div>
          <div>
            <span className="text-on-surface-variant text-xs font-semibold block uppercase">Tổng số ca đã đặt</span>
            <span className="text-2xl font-bold text-on-surface">{totalBookings}</span>
          </div>
        </div>

        <div className="bg-surface border border-default rounded-2xl p-6 shadow-md flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Award size={24} />
          </div>
          <div>
            <span className="text-on-surface-variant text-xs font-semibold block uppercase">Ca học đã tham gia</span>
            <span className="text-2xl font-bold text-on-surface">{completedAttended}</span>
          </div>
        </div>

        <div className="bg-surface border border-default rounded-2xl p-6 shadow-md flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Clock size={24} />
          </div>
          <div>
            <span className="text-on-surface-variant text-xs font-semibold block uppercase">Lịch học sắp tới</span>
            <span className="text-2xl font-bold text-on-surface">{pendingAttendance}</span>
          </div>
        </div>

        <div className="bg-surface border border-default rounded-2xl p-6 shadow-md flex items-center gap-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
            <MessageSquare size={24} />
          </div>
          <div>
            <span className="text-on-surface-variant text-xs font-semibold block uppercase">Đã gửi đánh giá</span>
            <span className="text-2xl font-bold text-on-surface">{feedbackedCount}</span>
          </div>
        </div>
      </div>

      {/* Main Section */}
      <section className="bg-surface border border-default rounded-2xl p-6 shadow-md">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-6 border-b border-slate-100">
          <h2 className="text-lg font-bold text-on-surface">Danh sách buổi học</h2>

          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-on-surface-variant whitespace-nowrap">Lọc theo:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-strong bg-surface px-3 py-1.5 text-sm focus:border-primary focus:ring-primary shadow-md"
            >
              <option value="ALL">Tất cả buổi học</option>
              <option value="COMPLETED_ATTENDED">Đã học (Được đánh giá)</option>
              <option value="NEEDS_FEEDBACK">Chưa đánh giá</option>
              <option value="FEEDBACKED">Đã đánh giá</option>
              <option value="BOOKED">Chờ học</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>
          </div>
        </div>

        {/* Table or Empty State */}
        {filteredBookings.length === 0 ? (
          <EmptyState
            message="Không tìm thấy lịch sử học tập phù hợp"
            description="Lịch sử các buổi học của bạn sẽ hiển thị ở đây sau khi bạn đăng ký và hoàn thành ca học."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-background text-on-surface-variant text-xs font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5 border-b border-default">Ngày học</th>
                  <th className="px-4 py-3.5 border-b border-default">Ca học</th>
                  <th className="px-4 py-3.5 border-b border-default">Giảng viên</th>
                  <th className="px-4 py-3.5 border-b border-default">Trạng thái</th>
                  <th className="px-4 py-3.5 border-b border-default">Điểm danh</th>
                  <th className="px-4 py-3.5 border-b border-default text-center">Đánh giá buổi học</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredBookings.map((booking) => {
                  const canFeedback = booking.status === 'COMPLETED' && booking.attendance === 'PRESENT';

                  return (
                    <tr key={booking.bookingId} className="hover:bg-background/50">
                      <td className="px-4 py-4 font-semibold text-on-surface">
                        {formatDate(booking.bookingDate)}
                      </td>
                      <td className="px-4 py-4 text-slate-700 font-medium">
                        {getSlotTime(booking.timeSlot)}
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        {booking.instructorName || 'Chưa phân công'}
                      </td>
                      <td className="px-4 py-4">
                        {getStatusBadge(booking.status)}
                      </td>
                      <td className="px-4 py-4">
                        {getAttendanceBadge(booking.attendance)}
                      </td>
                      <td className="px-4 py-4 text-center">
                        {canFeedback ? (
                          booking.hasFeedback ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs inline-flex items-center gap-1"
                              onClick={() => handleOpenViewModal(booking.bookingId)}
                            >
                              Xem đánh giá
                            </Button>
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              className="text-xs inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 border-none"
                              onClick={() => handleOpenSubmitModal(booking.bookingId)}
                            >
                              Đánh giá GV
                            </Button>
                          )
                        ) : (
                          <span className="text-disabled text-xs italic">
                            Chỉ đánh giá khi đã học
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Submission Feedback Modal */}
      <Modal
        open={isSubmitModalOpen}
        onClose={handleCloseSubmitModal}
        title="Đánh giá kết quả buổi học"
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmitFeedback)} className="space-y-6 py-4">
          <div className="bg-background border border-default rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="text-primary mt-0.5 shrink-0" size={18} />
            <div className="text-xs text-on-surface-variant space-y-1">
              <p className="font-bold text-slate-700">Đánh giá này không bắt buộc và ẩn danh đối với giảng viên.</p>
              <p>Chỉ có Học viên và Admin/Quản lý hệ thống được quyền xem chi tiết đánh giá này để cải thiện chất lượng đào tạo.</p>
            </div>
          </div>

          {/* Star Rating Selection */}
          <div className="text-center py-2 space-y-3">
            <label className="block text-sm font-bold text-slate-700">
              Bạn đánh giá buổi dạy này thế nào?
            </label>
            <Controller
              name="rating"
              control={control}
              render={({ field }) => (
                <div className="flex flex-col items-center gap-2">
                  <div className="flex justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className="p-1 hover:scale-110 active:scale-95 transition-transform focus:outline-none"
                        onClick={() => field.onChange(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(null)}
                      >
                        <Star
                          className="w-10 h-10 transition-colors"
                          fill={(hoverRating !== null ? star <= hoverRating : star <= field.value) ? '#fbbf24' : 'transparent'}
                          color="#fbbf24"
                          strokeWidth={1.5}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="font-bold text-primary text-sm min-h-[20px]">
                    {getRatingText(hoverRating !== null ? hoverRating : field.value)}
                  </span>
                </div>
              )}
            />
            {errors.rating && (
              <p className="text-xs font-semibold text-red-600">{errors.rating.message}</p>
            )}
          </div>

          {/* Comment Textarea */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700">
              Ý kiến đóng góp, nhận xét (Không bắt buộc)
            </label>
            <Controller
              name="comment"
              control={control}
              render={({ field }) => (
                <textarea
                  {...field}
                  rows={4}
                  maxLength={255}
                  placeholder="Nhập nhận xét của bạn về bài giảng, thái độ của giảng viên hoặc chất lượng xe tập..."
                  className="w-full rounded-xl border border-strong px-3 py-2 text-sm focus:border-primary focus:ring-primary shadow-md"
                />
              )}
            />
            <div className="flex justify-end">
              <span className="text-[10px] text-disabled">
                Tối đa 255 ký tự
              </span>
            </div>
            {errors.comment && (
              <p className="text-xs font-semibold text-red-600">{errors.comment.message}</p>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex gap-3 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              className="flex-1 text-sm font-semibold h-11"
              onClick={handleCloseSubmitModal}
              disabled={createFeedback.isPending}
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="flex-1 text-sm font-semibold h-11 bg-emerald-600 hover:bg-emerald-700 border-none"
              loading={createFeedback.isPending}
            >
              Gửi đánh giá
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Submitted Feedback Modal */}
      <Modal
        open={isViewModalOpen}
        onClose={handleCloseViewModal}
        title="Đánh giá của bạn về buổi học"
        size="md"
      >
        <div className="space-y-6 py-4">
          {isLoadingFeedback ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <span className="text-sm text-on-surface-variant mt-3">Đang tải đánh giá...</span>
            </div>
          ) : feedbackDetail ? (
            <>
              {/* Rating representation */}
              <div className="text-center space-y-2">
                <div className="flex justify-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className="w-8 h-8"
                      fill={star <= feedbackDetail.rating ? '#fbbf24' : 'transparent'}
                      color="#fbbf24"
                      strokeWidth={1.5}
                    />
                  ))}
                </div>
                <span className="font-bold text-primary block text-sm">
                  {getRatingText(feedbackDetail.rating)}
                </span>
                <span className="text-[11px] text-disabled block">
                  Đánh giá lúc: {formatDate(feedbackDetail.createdAt)}
                </span>
              </div>

              {/* Comment Content */}
              <div className="bg-background border border-default rounded-2xl p-5 space-y-3">
                <span className="text-xs font-bold text-on-surface-variant uppercase flex items-center gap-1">
                  <User size={12} className="text-disabled" />
                  Nội dung nhận xét
                </span>
                <p className="text-slate-700 text-sm italic font-medium leading-relaxed">
                  "{feedbackDetail.comment || 'Không có nhận xét chi tiết cho ca học này.'}"
                </p>
              </div>

              <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-3.5 flex items-start gap-3">
                <AlertCircle className="text-amber-600 mt-0.5 shrink-0" size={16} />
                <p className="text-xs text-amber-800 font-medium">
                  Đánh giá này chỉ được hiển thị với bạn và Admin nhằm quản lý chất lượng. Giảng viên không thể xem được.
                </p>
              </div>

              {/* Footer */}
              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  className="px-6 text-sm font-semibold h-11"
                  onClick={handleCloseViewModal}
                >
                  Đóng lại
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center py-6">
              <p className="text-on-surface-variant text-sm">Không tìm thấy thông tin đánh giá.</p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
